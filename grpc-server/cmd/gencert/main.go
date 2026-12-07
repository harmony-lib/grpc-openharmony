// gencert creates a self-signed server certificate for the TLS demo.
//
//	go run ./cmd/gencert                 # writes certs/server.crt + certs/server.key
//	go run ./cmd/gencert -ip 10.0.0.5    # extra SAN IP
//
// SANs: DNS localhost, IP 127.0.0.1, IP 192.168.43.4 (demo default) + -ip.
// Valid for 10 years. Copy certs/server.crt into the app's rawfile resources
// and pass its PEM content as rootCerts to grpc.credentials.createSsl().
package main

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/pem"
	"flag"
	"fmt"
	"math/big"
	"net"
	"os"
	"path/filepath"
	"time"
)

func main() {
	outDir := flag.String("out", "certs", "output directory")
	extraIP := flag.String("ip", "", "additional SAN IP address")
	flag.Parse()

	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		panic(err)
	}

	serial, err := rand.Int(rand.Reader, new(big.Int).Lsh(big.NewInt(1), 128))
	if err != nil {
		panic(err)
	}

	ips := []net.IP{net.ParseIP("127.0.0.1"), net.ParseIP("192.168.43.4")}
	if *extraIP != "" {
		ip := net.ParseIP(*extraIP)
		if ip == nil {
			panic("invalid -ip: " + *extraIP)
		}
		ips = append(ips, ip)
	}

	tmpl := x509.Certificate{
		SerialNumber: serial,
		Subject: pkix.Name{
			CommonName:   "localhost",
			Organization: []string{"grpc-openharmony demo"},
		},
		NotBefore:             time.Now().Add(-time.Hour),
		NotAfter:              time.Now().AddDate(10, 0, 0),
		KeyUsage:              x509.KeyUsageDigitalSignature | x509.KeyUsageCertSign,
		ExtKeyUsage:           []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
		BasicConstraintsValid: true,
		IsCA:                  true,
		DNSNames:              []string{"localhost"},
		IPAddresses:           ips,
	}

	der, err := x509.CreateCertificate(rand.Reader, &tmpl, &tmpl, &key.PublicKey, key)
	if err != nil {
		panic(err)
	}
	keyDER, err := x509.MarshalECPrivateKey(key)
	if err != nil {
		panic(err)
	}

	if err := os.MkdirAll(*outDir, 0o755); err != nil {
		panic(err)
	}
	certPath := filepath.Join(*outDir, "server.crt")
	keyPath := filepath.Join(*outDir, "server.key")

	certOut, err := os.Create(certPath)
	if err != nil {
		panic(err)
	}
	if err := pem.Encode(certOut, &pem.Block{Type: "CERTIFICATE", Bytes: der}); err != nil {
		panic(err)
	}
	certOut.Close()

	keyOut, err := os.OpenFile(keyPath, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, 0o600)
	if err != nil {
		panic(err)
	}
	if err := pem.Encode(keyOut, &pem.Block{Type: "EC PRIVATE KEY", Bytes: keyDER}); err != nil {
		panic(err)
	}
	keyOut.Close()

	fmt.Printf("wrote %s and %s (SAN: localhost, 127.0.0.1, 192.168.43.4", certPath, keyPath)
	if *extraIP != "" {
		fmt.Printf(", %s", *extraIP)
	}
	fmt.Println(")")
}