// smoketest exercises all 10 CalculationService RPCs against a running server.
//
//	go run ./cmd/smoketest                          # plaintext 127.0.0.1:8088
//	go run ./cmd/smoketest -tls -addr 127.0.0.1:8088
package main

import (
	"context"
	"crypto/x509"
	"flag"
	"fmt"
	"io"
	"os"
	"time"

	proto "grpc-server/pb/helloWorld"

	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials"
	"google.golang.org/grpc/credentials/insecure"
)

func must(err error, what string) {
	if err != nil {
		fmt.Printf("FAIL %s: %v\n", what, err)
		os.Exit(1)
	}
}

func main() {
	addr := flag.String("addr", "127.0.0.1:8088", "server address")
	useTLS := flag.Bool("tls", false, "use TLS with certs/server.crt as root CA")
	flag.Parse()

	var creds grpc.DialOption
	if *useTLS {
		pem, err := os.ReadFile("certs/server.crt")
		must(err, "read cert")
		pool := x509.NewCertPool()
		if !pool.AppendCertsFromPEM(pem) {
			panic("bad cert PEM")
		}
		creds = grpc.WithTransportCredentials(credentials.NewClientTLSFromCert(pool, ""))
	} else {
		creds = grpc.WithTransportCredentials(insecure.NewCredentials())
	}

	conn, err := grpc.NewClient(*addr, creds)
	must(err, "dial")
	defer conn.Close()
	c := proto.NewCalculationServiceClient(conn)
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	// Unary
	add, err := c.Add(ctx, &proto.AddRequest{Num1: 10, Num2: 32})
	must(err, "Add")
	fmt.Printf("OK Add: %g (%s)\n", add.Result, add.Expression)
	sub, err := c.Subtract(ctx, &proto.SubtractRequest{Num1: add.Result, Num2: 7})
	must(err, "Subtract")
	fmt.Printf("OK Subtract: %g\n", sub.Result)
	mul, err := c.Multiply(ctx, &proto.MultiplyRequest{Num1: 6, Num2: 7})
	must(err, "Multiply")
	fmt.Printf("OK Multiply: %g\n", mul.Result)
	div, err := c.Divide(ctx, &proto.DivideRequest{Num1: 10, Num2: 4})
	must(err, "Divide")
	fmt.Printf("OK Divide: %g\n", div.Result)
	dz, err := c.Divide(ctx, &proto.DivideRequest{Num1: 1, Num2: 0})
	must(err, "Divide/0")
	if !dz.DividedByZero {
		panic("expected divided_by_zero")
	}
	fmt.Println("OK Divide/0 flagged")

	// Server streaming: Fibonacci
	fib, err := c.Fibonacci(ctx, &proto.FibonacciRequest{Count: 8})
	must(err, "Fibonacci")
	n := 0
	var last float64
	for {
		m, err := fib.Recv()
		if err == io.EOF {
			break
		}
		must(err, "Fibonacci.Recv")
		last = m.Value
		n++
	}
	if n != 8 || last != 13 {
		panic(fmt.Sprintf("Fibonacci: n=%d last=%g", n, last))
	}
	fmt.Printf("OK Fibonacci: %d msgs, last=%g\n", n, last)

	// Client streaming: Sum
	sum, err := c.Sum(ctx)
	must(err, "Sum")
	for i := 1; i <= 5; i++ {
		must(sum.Send(&proto.NumberRequest{Value: float64(i)}), "Sum.Send")
	}
	sr, err := sum.CloseAndRecv()
	must(err, "Sum.CloseAndRecv")
	if sr.Total != 15 || sr.Count != 5 || sr.Average != 3 {
		panic(fmt.Sprintf("Sum: %+v", sr))
	}
	fmt.Printf("OK Sum: total=%g count=%d avg=%g\n", sr.Total, sr.Count, sr.Average)

	// Client streaming: BatchCalculate
	batch, err := c.BatchCalculate(ctx)
	must(err, "BatchCalculate")
	items := []*proto.BatchItem{
		{Operation: "add", Num1: 3, Num2: 4},
		{Operation: "multiply", Num1: 6, Num2: 7},
		{Operation: "divide", Num1: 10, Num2: 4},
		{Operation: "divide", Num1: 1, Num2: 0},
		{Operation: "modulo", Num1: 9, Num2: 2},
	}
	for _, it := range items {
		must(batch.Send(it), "Batch.Send")
	}
	br, err := batch.CloseAndRecv()
	must(err, "Batch.CloseAndRecv")
	if br.SuccessCount != 3 || br.ErrorCount != 2 {
		panic(fmt.Sprintf("Batch: %+v", br))
	}
	fmt.Printf("OK BatchCalculate: success=%d error=%d\n", br.SuccessCount, br.ErrorCount)

	// Bidi: RealtimeCalculate
	rt, err := c.RealtimeCalculate(ctx)
	must(err, "RealtimeCalculate")
	exprs := []string{"3 + 5", "12.5 * 2", "10 / 4", "bad expr"}
	for i, e := range exprs {
		must(rt.Send(&proto.CalculateRequest{Expression: e, RequestId: fmt.Sprintf("req-%d", i+1)}), "RT.Send")
	}
	must(rt.CloseSend(), "RT.CloseSend")
	okCount, errCount := 0, 0
	for {
		m, err := rt.Recv()
		if err == io.EOF {
			break
		}
		must(err, "RT.Recv")
		if m.Success {
			okCount++
		} else {
			errCount++
		}
	}
	if okCount != 3 || errCount != 1 {
		panic(fmt.Sprintf("RT: ok=%d err=%d", okCount, errCount))
	}
	fmt.Printf("OK RealtimeCalculate: ok=%d err=%d\n", okCount, errCount)

	// Bidi: TransformPipeline
	tp, err := c.TransformPipeline(ctx)
	must(err, "TransformPipeline")
	steps := []*proto.TransformStep{
		{Input: 2, Type: proto.TransformType_TRANSFORM_MULTIPLY, Param: 3},
		{Input: 6, Type: proto.TransformType_TRANSFORM_ADD, Param: 4},
		{Input: 10, Type: proto.TransformType_TRANSFORM_SQRT},
		{Input: 10, Type: proto.TransformType_TRANSFORM_POWER, Param: 2},
	}
	for _, s := range steps {
		must(tp.Send(s), "TP.Send")
	}
	must(tp.CloseSend(), "TP.CloseSend")
	want := []float64{6, 10, 3.1622776601683795, 100}
	i := 0
	for {
		m, err := tp.Recv()
		if err == io.EOF {
			break
		}
		must(err, "TP.Recv")
		if m.Output != want[i] {
			panic(fmt.Sprintf("TP step %d: got %g want %g", i, m.Output, want[i]))
		}
		i++
	}
	fmt.Printf("OK TransformPipeline: %d steps\n", i)

	// Server streaming: ListHistory
	hist, err := c.ListHistory(ctx, &proto.ListHistoryRequest{Limit: 5})
	must(err, "ListHistory")
	hn := 0
	for {
		_, err := hist.Recv()
		if err == io.EOF {
			break
		}
		must(err, "History.Recv")
		hn++
	}
	if hn == 0 {
		panic("ListHistory: expected records from earlier calls")
	}
	fmt.Printf("OK ListHistory: %d records\n", hn)

	fmt.Println("ALL 10 RPCs PASSED")
}