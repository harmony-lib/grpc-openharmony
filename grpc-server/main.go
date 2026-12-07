// gRPC test server for the grpc-openharmony demo app.
//
// Implements all 10 RPCs of calculation.CalculationService (four gRPC modes).
//
// Run plaintext (default, compatible with the original basic example):
//
//	go run .                     # listens on 0.0.0.0:8088, h2c
//
// Run with TLS:
//
//	go run ./cmd/gencert         # once: creates certs/server.crt + server.key
//	go run . -tls                # listens on 0.0.0.0:8088, TLS
//	go run . -tls -addr :9000    # custom address
//
// The generated certificate is valid for localhost / 127.0.0.1 / 192.168.43.4
// (see cmd/gencert). Clients using the C-core transport must pass the server
// certificate PEM as rootCerts; for self-signed servers also set the channel
// option "grpc.ssl_target_name_override" (e.g. "localhost").
package main

import (
	"context"
	"flag"
	"fmt"
	"io"
	"math"
	"net"
	"strconv"
	"strings"
	"sync"
	"time"

	proto "grpc-server/pb/helloWorld"

	"google.golang.org/grpc"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/credentials"
	servermetadata "google.golang.org/grpc/metadata"
	"google.golang.org/grpc/metadata"
	"google.golang.org/grpc/status"
)

// ── Calculation history (for ListHistory) ─────────────────────────────────

type historyEntry struct {
	operation string
	num1      float64
	num2      float64
	result    float64
}

var (
	historyMu sync.Mutex
	history   []historyEntry

	// "plaintext" or "TLS" — echoed to clients in response metadata.
	serverMode = "plaintext"
)

// sendHeaders attaches demo response headers (initial metadata).
func sendHeaders(ctx context.Context, md servermetadata.MD) error {
	md.Set("x-server-mode", serverMode)
	return grpc.SendHeader(ctx, md)
}

func record(operation string, num1, num2, result float64) {
	historyMu.Lock()
	defer historyMu.Unlock()
	history = append(history, historyEntry{operation, num1, num2, result})
	if len(history) > 1000 {
		history = history[len(history)-1000:]
	}
}

// ── Server ─────────────────────────────────────────────────────────────────

type Server struct {
	proto.UnimplementedCalculationServiceServer
}

func expression(op string, num1, num2, result float64) string {
	return fmt.Sprintf("%g %s %g = %g", num1, op, num2, result)
}

// ── Unary ──────────────────────────────────────────────────────────────────

func (s Server) Add(ctx context.Context, req *proto.AddRequest) (*proto.AddResponse, error) {
	fmt.Printf("Add(%g, %g)\n", req.Num1, req.Num2)
	// Echo the client's custom metadata and add response headers.
	md := servermetadata.MD{}
	if v, ok := metadata.FromIncomingContext(ctx); ok {
		if ids := v.Get("x-request-id"); len(ids) > 0 {
			md.Set("x-request-id", ids[0])
		}
	}
	if err := sendHeaders(ctx, md); err != nil {
		return nil, err
	}
	result := req.Num1 + req.Num2
	record("add", req.Num1, req.Num2, result)
	return &proto.AddResponse{Result: result, Expression: expression("+", req.Num1, req.Num2, result)}, nil
}

func (s Server) Subtract(ctx context.Context, req *proto.SubtractRequest) (*proto.SubtractResponse, error) {
	fmt.Printf("Subtract(%g, %g)\n", req.Num1, req.Num2)
	result := req.Num1 - req.Num2
	record("subtract", req.Num1, req.Num2, result)
	return &proto.SubtractResponse{Result: result, Expression: expression("-", req.Num1, req.Num2, result)}, nil
}

func (s Server) Multiply(ctx context.Context, req *proto.MultiplyRequest) (*proto.MultiplyResponse, error) {
	fmt.Printf("Multiply(%g, %g)\n", req.Num1, req.Num2)
	result := req.Num1 * req.Num2
	record("multiply", req.Num1, req.Num2, result)
	return &proto.MultiplyResponse{Result: result, Expression: expression("*", req.Num1, req.Num2, result)}, nil
}

func (s Server) Divide(ctx context.Context, req *proto.DivideRequest) (*proto.DivideResponse, error) {
	fmt.Printf("Divide(%g, %g)\n", req.Num1, req.Num2)
	if req.Num2 == 0 {
		return &proto.DivideResponse{Result: 0, Expression: "division by zero", DividedByZero: true}, nil
	}
	result := req.Num1 / req.Num2
	record("divide", req.Num1, req.Num2, result)
	return &proto.DivideResponse{Result: result, Expression: expression("/", req.Num1, req.Num2, result)}, nil
}

// ── Server streaming ───────────────────────────────────────────────────────

func (s Server) Fibonacci(req *proto.FibonacciRequest, stream proto.CalculationService_FibonacciServer) error {
	fmt.Printf("Fibonacci(count=%d)\n", req.Count)
	if req.Count <= 0 || req.Count > 1000 {
		return status.Error(codes.InvalidArgument, "count must be in (0, 1000]")
	}
	// Response headers up front, a trailer with the number of messages sent.
	if err := sendHeaders(stream.Context(), servermetadata.MD{}); err != nil {
		return err
	}
	stream.SetTrailer(metadata.Pairs("x-stream-count", strconv.FormatInt(int64(req.Count), 10)))
	a, b := int64(0), int64(1)
	for i := int32(0); i < req.Count; i++ {
		if err := stream.Send(&proto.NumberResponse{Index: int64(i), Value: float64(a)}); err != nil {
			return err
		}
		a, b = b, a+b
		select {
		case <-stream.Context().Done():
			return stream.Context().Err()
		case <-time.After(100 * time.Millisecond):
		}
	}
	return nil
}

func (s Server) ListHistory(req *proto.ListHistoryRequest, stream proto.CalculationService_ListHistoryServer) error {
	fmt.Printf("ListHistory(limit=%d, operation=%q)\n", req.Limit, req.Operation)
	historyMu.Lock()
	snapshot := make([]historyEntry, len(history))
	copy(snapshot, history)
	historyMu.Unlock()

	limit := int(req.Limit)
	if limit <= 0 {
		limit = 10
	}
	sent := 0
	for i := len(snapshot) - 1; i >= 0 && sent < limit; i-- {
		e := snapshot[i]
		if req.Operation != "" && e.operation != req.Operation {
			continue
		}
		if err := stream.Send(&proto.CalculationRecord{
			Operation: e.operation,
			Num1:      e.num1,
			Num2:      e.num2,
			Result:    e.result,
			Timestamp: time.Now().UnixMilli(),
		}); err != nil {
			return err
		}
		sent++
	}
	return nil
}

// ── Client streaming ───────────────────────────────────────────────────────

func (s Server) Sum(stream proto.CalculationService_SumServer) error {
	var total float64
	var count int32
	for {
		req, err := stream.Recv()
		if err == io.EOF {
			break
		}
		if err != nil {
			return err
		}
		total += req.Value
		count++
	}
	fmt.Printf("Sum: total=%g count=%d\n", total, count)
	var average float64
	if count > 0 {
		average = total / float64(count)
	}
	return stream.SendAndClose(&proto.SumResponse{Total: total, Count: count, Average: average})
}

func applyBatchItem(item *proto.BatchItem) *proto.BatchResultItem {
	out := &proto.BatchResultItem{
		Operation: item.Operation,
		Num1:      item.Num1,
		Num2:      item.Num2,
		Success:   true,
	}
	switch strings.ToLower(item.Operation) {
	case "add", "+":
		out.Result = item.Num1 + item.Num2
	case "subtract", "-":
		out.Result = item.Num1 - item.Num2
	case "multiply", "*":
		out.Result = item.Num1 * item.Num2
	case "divide", "/":
		if item.Num2 == 0 {
			out.Success = false
			out.ErrorMessage = "division by zero"
		} else {
			out.Result = item.Num1 / item.Num2
		}
	default:
		out.Success = false
		out.ErrorMessage = "unknown operation: " + item.Operation
	}
	return out
}

func (s Server) BatchCalculate(stream proto.CalculationService_BatchCalculateServer) error {
	result := &proto.BatchResult{}
	for {
		item, err := stream.Recv()
		if err == io.EOF {
			break
		}
		if err != nil {
			return err
		}
		out := applyBatchItem(item)
		result.Items = append(result.Items, out)
		if out.Success {
			result.SuccessCount++
			record(strings.ToLower(item.Operation), item.Num1, item.Num2, out.Result)
		} else {
			result.ErrorCount++
		}
	}
	fmt.Printf("BatchCalculate: success=%d error=%d\n", result.SuccessCount, result.ErrorCount)
	return stream.SendAndClose(result)
}

// ── Bidirectional streaming ────────────────────────────────────────────────

// evalExpression evaluates simple "num op num" expressions, e.g. "3 + 5",
// "12.5 * 2", "10 / 4". Supported operators: + - * / %.
func evalExpression(expr string) (float64, error) {
	fields := strings.Fields(expr)
	if len(fields) != 3 {
		return 0, fmt.Errorf("expected 'num op num', got %q", expr)
	}
	a, err := strconv.ParseFloat(fields[0], 64)
	if err != nil {
		return 0, fmt.Errorf("invalid left operand: %q", fields[0])
	}
	b, err := strconv.ParseFloat(fields[2], 64)
	if err != nil {
		return 0, fmt.Errorf("invalid right operand: %q", fields[2])
	}
	switch fields[1] {
	case "+":
		return a + b, nil
	case "-":
		return a - b, nil
	case "*":
		return a * b, nil
	case "/":
		if b == 0 {
			return 0, fmt.Errorf("division by zero")
		}
		return a / b, nil
	case "%":
		if b == 0 {
			return 0, fmt.Errorf("modulo by zero")
		}
		return math.Mod(a, b), nil
	default:
		return 0, fmt.Errorf("unsupported operator: %q", fields[1])
	}
}

func (s Server) RealtimeCalculate(stream proto.CalculationService_RealtimeCalculateServer) error {
	for {
		req, err := stream.Recv()
		if err == io.EOF {
			return nil
		}
		if err != nil {
			return err
		}
		fmt.Printf("RealtimeCalculate(%q, id=%s)\n", req.Expression, req.RequestId)
		resp := &proto.CalculateResponse{RequestId: req.RequestId, ParsedExpression: req.Expression}
		result, evalErr := evalExpression(req.Expression)
		if evalErr != nil {
			resp.Success = false
			resp.ErrorMessage = evalErr.Error()
		} else {
			resp.Success = true
			resp.Result = result
		}
		if err := stream.Send(resp); err != nil {
			return err
		}
	}
}

func applyTransform(step *proto.TransformStep) (float64, error) {
	switch step.Type {
	case proto.TransformType_TRANSFORM_MULTIPLY:
		return step.Input * step.Param, nil
	case proto.TransformType_TRANSFORM_ADD:
		return step.Input + step.Param, nil
	case proto.TransformType_TRANSFORM_POWER:
		return math.Pow(step.Input, step.Param), nil
	case proto.TransformType_TRANSFORM_SQRT:
		if step.Input < 0 {
			return 0, fmt.Errorf("sqrt of negative number")
		}
		return math.Sqrt(step.Input), nil
	case proto.TransformType_TRANSFORM_ABS:
		return math.Abs(step.Input), nil
	default:
		return 0, fmt.Errorf("unspecified transform type")
	}
}

func (s Server) TransformPipeline(stream proto.CalculationService_TransformPipelineServer) error {
	var index int32
	for {
		step, err := stream.Recv()
		if err == io.EOF {
			return nil
		}
		if err != nil {
			return err
		}
		output, tErr := applyTransform(step)
		if tErr != nil {
			return status.Errorf(codes.InvalidArgument, "step %d: %v", index, tErr)
		}
		if err := stream.Send(&proto.TransformResult{
			Input:     step.Input,
			Output:    output,
			Type:      step.Type,
			StepIndex: index,
		}); err != nil {
			return err
		}
		index++
	}
}

// ── main ───────────────────────────────────────────────────────────────────

func main() {
	addr := flag.String("addr", "0.0.0.0:8088", "listen address")
	useTLS := flag.Bool("tls", false, "enable TLS (requires certs/server.crt + certs/server.key, see cmd/gencert)")
	certFile := flag.String("cert", "certs/server.crt", "TLS certificate file")
	keyFile := flag.String("key", "certs/server.key", "TLS private key file")
	flag.Parse()

	var opts []grpc.ServerOption
	if *useTLS {
		creds, err := credentials.NewServerTLSFromFile(*certFile, *keyFile)
		if err != nil {
			panic("failed to load TLS credentials: " + err.Error() + " (run: go run ./cmd/gencert)")
		}
		opts = append(opts, grpc.Creds(creds))
	}

	g := grpc.NewServer(opts...)
	proto.RegisterCalculationServiceServer(g, &Server{})
	lis, err := net.Listen("tcp", *addr)
	if err != nil {
		panic("failed to listen: " + err.Error())
	}
	mode := "plaintext (h2c)"
	if *useTLS {
		mode = "TLS"
		serverMode = "TLS"
	}
	fmt.Printf("CalculationService server listening on %s [%s]\n", *addr, mode)
	if err := g.Serve(lis); err != nil {
		panic("failed to start grpc: " + err.Error())
	}
}