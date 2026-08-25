import $protobuf from '@ohos/protobufjs';

import Long = require("long");
/** Namespace calculation. */
export namespace calculation {

    /** Represents a CalculationService */
    class CalculationService extends $protobuf.rpc.Service {

        /**
         * Constructs a new CalculationService service.
         * @param rpcImpl RPC implementation
         * @param [requestDelimited=false] Whether requests are length-delimited
         * @param [responseDelimited=false] Whether responses are length-delimited
         */
        constructor(rpcImpl: $protobuf.RPCImpl, requestDelimited?: boolean, responseDelimited?: boolean);

        /**
         * Creates new CalculationService service using the specified rpc implementation.
         * @param rpcImpl RPC implementation
         * @param [requestDelimited=false] Whether requests are length-delimited
         * @param [responseDelimited=false] Whether responses are length-delimited
         * @returns RPC service. Useful where requests and/or responses are streamed.
         */
        public static create(rpcImpl: $protobuf.RPCImpl, requestDelimited?: boolean, responseDelimited?: boolean): CalculationService;

        /**
         * Calls Add.
         * @param request AddRequest message or plain object
         * @param callback Node-style callback called with the error, if any, and AddResponse
         */
        public add(request: calculation.IAddRequest, callback: calculation.CalculationService.AddCallback): void;

        /**
         * Calls Add.
         * @param request AddRequest message or plain object
         * @returns Promise
         */
        public add(request: calculation.IAddRequest): Promise<calculation.AddResponse>;

        /**
         * Calls Subtract.
         * @param request SubtractRequest message or plain object
         * @param callback Node-style callback called with the error, if any, and SubtractResponse
         */
        public subtract(request: calculation.ISubtractRequest, callback: calculation.CalculationService.SubtractCallback): void;

        /**
         * Calls Subtract.
         * @param request SubtractRequest message or plain object
         * @returns Promise
         */
        public subtract(request: calculation.ISubtractRequest): Promise<calculation.SubtractResponse>;

        /**
         * Calls Multiply.
         * @param request MultiplyRequest message or plain object
         * @param callback Node-style callback called with the error, if any, and MultiplyResponse
         */
        public multiply(request: calculation.IMultiplyRequest, callback: calculation.CalculationService.MultiplyCallback): void;

        /**
         * Calls Multiply.
         * @param request MultiplyRequest message or plain object
         * @returns Promise
         */
        public multiply(request: calculation.IMultiplyRequest): Promise<calculation.MultiplyResponse>;

        /**
         * Calls Divide.
         * @param request DivideRequest message or plain object
         * @param callback Node-style callback called with the error, if any, and DivideResponse
         */
        public divide(request: calculation.IDivideRequest, callback: calculation.CalculationService.DivideCallback): void;

        /**
         * Calls Divide.
         * @param request DivideRequest message or plain object
         * @returns Promise
         */
        public divide(request: calculation.IDivideRequest): Promise<calculation.DivideResponse>;

        /**
         * Calls Fibonacci.
         * @param request FibonacciRequest message or plain object
         * @param callback Node-style callback called with the error, if any, and NumberResponse
         */
        public fibonacci(request: calculation.IFibonacciRequest, callback: calculation.CalculationService.FibonacciCallback): void;

        /**
         * Calls Fibonacci.
         * @param request FibonacciRequest message or plain object
         * @returns Promise
         */
        public fibonacci(request: calculation.IFibonacciRequest): Promise<calculation.NumberResponse>;

        /**
         * Calls ListHistory.
         * @param request ListHistoryRequest message or plain object
         * @param callback Node-style callback called with the error, if any, and CalculationRecord
         */
        public listHistory(request: calculation.IListHistoryRequest, callback: calculation.CalculationService.ListHistoryCallback): void;

        /**
         * Calls ListHistory.
         * @param request ListHistoryRequest message or plain object
         * @returns Promise
         */
        public listHistory(request: calculation.IListHistoryRequest): Promise<calculation.CalculationRecord>;

        /**
         * Calls Sum.
         * @param request NumberRequest message or plain object
         * @param callback Node-style callback called with the error, if any, and SumResponse
         */
        public sum(request: calculation.INumberRequest, callback: calculation.CalculationService.SumCallback): void;

        /**
         * Calls Sum.
         * @param request NumberRequest message or plain object
         * @returns Promise
         */
        public sum(request: calculation.INumberRequest): Promise<calculation.SumResponse>;

        /**
         * Calls BatchCalculate.
         * @param request BatchItem message or plain object
         * @param callback Node-style callback called with the error, if any, and BatchResult
         */
        public batchCalculate(request: calculation.IBatchItem, callback: calculation.CalculationService.BatchCalculateCallback): void;

        /**
         * Calls BatchCalculate.
         * @param request BatchItem message or plain object
         * @returns Promise
         */
        public batchCalculate(request: calculation.IBatchItem): Promise<calculation.BatchResult>;

        /**
         * Calls RealtimeCalculate.
         * @param request CalculateRequest message or plain object
         * @param callback Node-style callback called with the error, if any, and CalculateResponse
         */
        public realtimeCalculate(request: calculation.ICalculateRequest, callback: calculation.CalculationService.RealtimeCalculateCallback): void;

        /**
         * Calls RealtimeCalculate.
         * @param request CalculateRequest message or plain object
         * @returns Promise
         */
        public realtimeCalculate(request: calculation.ICalculateRequest): Promise<calculation.CalculateResponse>;

        /**
         * Calls TransformPipeline.
         * @param request TransformStep message or plain object
         * @param callback Node-style callback called with the error, if any, and TransformResult
         */
        public transformPipeline(request: calculation.ITransformStep, callback: calculation.CalculationService.TransformPipelineCallback): void;

        /**
         * Calls TransformPipeline.
         * @param request TransformStep message or plain object
         * @returns Promise
         */
        public transformPipeline(request: calculation.ITransformStep): Promise<calculation.TransformResult>;
    }

    namespace CalculationService {

        /**
         * Callback as used by {@link calculation.CalculationService#add}.
         * @param error Error, if any
         * @param [response] AddResponse
         */
        type AddCallback = (error: (Error|null), response?: calculation.AddResponse) => void;

        /**
         * Callback as used by {@link calculation.CalculationService#subtract}.
         * @param error Error, if any
         * @param [response] SubtractResponse
         */
        type SubtractCallback = (error: (Error|null), response?: calculation.SubtractResponse) => void;

        /**
         * Callback as used by {@link calculation.CalculationService#multiply}.
         * @param error Error, if any
         * @param [response] MultiplyResponse
         */
        type MultiplyCallback = (error: (Error|null), response?: calculation.MultiplyResponse) => void;

        /**
         * Callback as used by {@link calculation.CalculationService#divide}.
         * @param error Error, if any
         * @param [response] DivideResponse
         */
        type DivideCallback = (error: (Error|null), response?: calculation.DivideResponse) => void;

        /**
         * Callback as used by {@link calculation.CalculationService#fibonacci}.
         * @param error Error, if any
         * @param [response] NumberResponse
         */
        type FibonacciCallback = (error: (Error|null), response?: calculation.NumberResponse) => void;

        /**
         * Callback as used by {@link calculation.CalculationService#listHistory}.
         * @param error Error, if any
         * @param [response] CalculationRecord
         */
        type ListHistoryCallback = (error: (Error|null), response?: calculation.CalculationRecord) => void;

        /**
         * Callback as used by {@link calculation.CalculationService#sum}.
         * @param error Error, if any
         * @param [response] SumResponse
         */
        type SumCallback = (error: (Error|null), response?: calculation.SumResponse) => void;

        /**
         * Callback as used by {@link calculation.CalculationService#batchCalculate}.
         * @param error Error, if any
         * @param [response] BatchResult
         */
        type BatchCalculateCallback = (error: (Error|null), response?: calculation.BatchResult) => void;

        /**
         * Callback as used by {@link calculation.CalculationService#realtimeCalculate}.
         * @param error Error, if any
         * @param [response] CalculateResponse
         */
        type RealtimeCalculateCallback = (error: (Error|null), response?: calculation.CalculateResponse) => void;

        /**
         * Callback as used by {@link calculation.CalculationService#transformPipeline}.
         * @param error Error, if any
         * @param [response] TransformResult
         */
        type TransformPipelineCallback = (error: (Error|null), response?: calculation.TransformResult) => void;
    }

    /** Properties of an AddRequest. */
    interface IAddRequest {

        /** AddRequest num1 */
        num1?: (number|null);

        /** AddRequest num2 */
        num2?: (number|null);
    }

    /** Represents an AddRequest. */
    class AddRequest implements IAddRequest {

        /**
         * Constructs a new AddRequest.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.IAddRequest);

        /** AddRequest num1. */
        public num1: number;

        /** AddRequest num2. */
        public num2: number;

        /**
         * Creates a new AddRequest instance using the specified properties.
         * @param [properties] Properties to set
         * @returns AddRequest instance
         */
        public static create(properties?: calculation.IAddRequest): calculation.AddRequest;

        /**
         * Encodes the specified AddRequest message. Does not implicitly {@link calculation.AddRequest.verify|verify} messages.
         * @param message AddRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.IAddRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified AddRequest message, length delimited. Does not implicitly {@link calculation.AddRequest.verify|verify} messages.
         * @param message AddRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.IAddRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes an AddRequest message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns AddRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.AddRequest;

        /**
         * Decodes an AddRequest message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns AddRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.AddRequest;

        /**
         * Verifies an AddRequest message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates an AddRequest message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns AddRequest
         */
        public static fromObject(object: { [k: string]: any }): calculation.AddRequest;

        /**
         * Creates a plain object from an AddRequest message. Also converts values to other types if specified.
         * @param message AddRequest
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.AddRequest, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this AddRequest to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for AddRequest
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of an AddResponse. */
    interface IAddResponse {

        /** AddResponse result */
        result?: (number|null);

        /** AddResponse expression */
        expression?: (string|null);
    }

    /** Represents an AddResponse. */
    class AddResponse implements IAddResponse {

        /**
         * Constructs a new AddResponse.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.IAddResponse);

        /** AddResponse result. */
        public result: number;

        /** AddResponse expression. */
        public expression: string;

        /**
         * Creates a new AddResponse instance using the specified properties.
         * @param [properties] Properties to set
         * @returns AddResponse instance
         */
        public static create(properties?: calculation.IAddResponse): calculation.AddResponse;

        /**
         * Encodes the specified AddResponse message. Does not implicitly {@link calculation.AddResponse.verify|verify} messages.
         * @param message AddResponse message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.IAddResponse, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified AddResponse message, length delimited. Does not implicitly {@link calculation.AddResponse.verify|verify} messages.
         * @param message AddResponse message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.IAddResponse, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes an AddResponse message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns AddResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.AddResponse;

        /**
         * Decodes an AddResponse message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns AddResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.AddResponse;

        /**
         * Verifies an AddResponse message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates an AddResponse message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns AddResponse
         */
        public static fromObject(object: { [k: string]: any }): calculation.AddResponse;

        /**
         * Creates a plain object from an AddResponse message. Also converts values to other types if specified.
         * @param message AddResponse
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.AddResponse, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this AddResponse to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for AddResponse
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a SubtractRequest. */
    interface ISubtractRequest {

        /** SubtractRequest num1 */
        num1?: (number|null);

        /** SubtractRequest num2 */
        num2?: (number|null);
    }

    /** Represents a SubtractRequest. */
    class SubtractRequest implements ISubtractRequest {

        /**
         * Constructs a new SubtractRequest.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.ISubtractRequest);

        /** SubtractRequest num1. */
        public num1: number;

        /** SubtractRequest num2. */
        public num2: number;

        /**
         * Creates a new SubtractRequest instance using the specified properties.
         * @param [properties] Properties to set
         * @returns SubtractRequest instance
         */
        public static create(properties?: calculation.ISubtractRequest): calculation.SubtractRequest;

        /**
         * Encodes the specified SubtractRequest message. Does not implicitly {@link calculation.SubtractRequest.verify|verify} messages.
         * @param message SubtractRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.ISubtractRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified SubtractRequest message, length delimited. Does not implicitly {@link calculation.SubtractRequest.verify|verify} messages.
         * @param message SubtractRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.ISubtractRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a SubtractRequest message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns SubtractRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.SubtractRequest;

        /**
         * Decodes a SubtractRequest message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns SubtractRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.SubtractRequest;

        /**
         * Verifies a SubtractRequest message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a SubtractRequest message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns SubtractRequest
         */
        public static fromObject(object: { [k: string]: any }): calculation.SubtractRequest;

        /**
         * Creates a plain object from a SubtractRequest message. Also converts values to other types if specified.
         * @param message SubtractRequest
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.SubtractRequest, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this SubtractRequest to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for SubtractRequest
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a SubtractResponse. */
    interface ISubtractResponse {

        /** SubtractResponse result */
        result?: (number|null);

        /** SubtractResponse expression */
        expression?: (string|null);
    }

    /** Represents a SubtractResponse. */
    class SubtractResponse implements ISubtractResponse {

        /**
         * Constructs a new SubtractResponse.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.ISubtractResponse);

        /** SubtractResponse result. */
        public result: number;

        /** SubtractResponse expression. */
        public expression: string;

        /**
         * Creates a new SubtractResponse instance using the specified properties.
         * @param [properties] Properties to set
         * @returns SubtractResponse instance
         */
        public static create(properties?: calculation.ISubtractResponse): calculation.SubtractResponse;

        /**
         * Encodes the specified SubtractResponse message. Does not implicitly {@link calculation.SubtractResponse.verify|verify} messages.
         * @param message SubtractResponse message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.ISubtractResponse, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified SubtractResponse message, length delimited. Does not implicitly {@link calculation.SubtractResponse.verify|verify} messages.
         * @param message SubtractResponse message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.ISubtractResponse, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a SubtractResponse message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns SubtractResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.SubtractResponse;

        /**
         * Decodes a SubtractResponse message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns SubtractResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.SubtractResponse;

        /**
         * Verifies a SubtractResponse message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a SubtractResponse message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns SubtractResponse
         */
        public static fromObject(object: { [k: string]: any }): calculation.SubtractResponse;

        /**
         * Creates a plain object from a SubtractResponse message. Also converts values to other types if specified.
         * @param message SubtractResponse
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.SubtractResponse, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this SubtractResponse to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for SubtractResponse
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a MultiplyRequest. */
    interface IMultiplyRequest {

        /** MultiplyRequest num1 */
        num1?: (number|null);

        /** MultiplyRequest num2 */
        num2?: (number|null);
    }

    /** Represents a MultiplyRequest. */
    class MultiplyRequest implements IMultiplyRequest {

        /**
         * Constructs a new MultiplyRequest.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.IMultiplyRequest);

        /** MultiplyRequest num1. */
        public num1: number;

        /** MultiplyRequest num2. */
        public num2: number;

        /**
         * Creates a new MultiplyRequest instance using the specified properties.
         * @param [properties] Properties to set
         * @returns MultiplyRequest instance
         */
        public static create(properties?: calculation.IMultiplyRequest): calculation.MultiplyRequest;

        /**
         * Encodes the specified MultiplyRequest message. Does not implicitly {@link calculation.MultiplyRequest.verify|verify} messages.
         * @param message MultiplyRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.IMultiplyRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified MultiplyRequest message, length delimited. Does not implicitly {@link calculation.MultiplyRequest.verify|verify} messages.
         * @param message MultiplyRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.IMultiplyRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a MultiplyRequest message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns MultiplyRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.MultiplyRequest;

        /**
         * Decodes a MultiplyRequest message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns MultiplyRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.MultiplyRequest;

        /**
         * Verifies a MultiplyRequest message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a MultiplyRequest message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns MultiplyRequest
         */
        public static fromObject(object: { [k: string]: any }): calculation.MultiplyRequest;

        /**
         * Creates a plain object from a MultiplyRequest message. Also converts values to other types if specified.
         * @param message MultiplyRequest
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.MultiplyRequest, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this MultiplyRequest to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for MultiplyRequest
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a MultiplyResponse. */
    interface IMultiplyResponse {

        /** MultiplyResponse result */
        result?: (number|null);

        /** MultiplyResponse expression */
        expression?: (string|null);
    }

    /** Represents a MultiplyResponse. */
    class MultiplyResponse implements IMultiplyResponse {

        /**
         * Constructs a new MultiplyResponse.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.IMultiplyResponse);

        /** MultiplyResponse result. */
        public result: number;

        /** MultiplyResponse expression. */
        public expression: string;

        /**
         * Creates a new MultiplyResponse instance using the specified properties.
         * @param [properties] Properties to set
         * @returns MultiplyResponse instance
         */
        public static create(properties?: calculation.IMultiplyResponse): calculation.MultiplyResponse;

        /**
         * Encodes the specified MultiplyResponse message. Does not implicitly {@link calculation.MultiplyResponse.verify|verify} messages.
         * @param message MultiplyResponse message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.IMultiplyResponse, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified MultiplyResponse message, length delimited. Does not implicitly {@link calculation.MultiplyResponse.verify|verify} messages.
         * @param message MultiplyResponse message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.IMultiplyResponse, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a MultiplyResponse message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns MultiplyResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.MultiplyResponse;

        /**
         * Decodes a MultiplyResponse message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns MultiplyResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.MultiplyResponse;

        /**
         * Verifies a MultiplyResponse message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a MultiplyResponse message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns MultiplyResponse
         */
        public static fromObject(object: { [k: string]: any }): calculation.MultiplyResponse;

        /**
         * Creates a plain object from a MultiplyResponse message. Also converts values to other types if specified.
         * @param message MultiplyResponse
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.MultiplyResponse, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this MultiplyResponse to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for MultiplyResponse
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a DivideRequest. */
    interface IDivideRequest {

        /** DivideRequest num1 */
        num1?: (number|null);

        /** DivideRequest num2 */
        num2?: (number|null);
    }

    /** Represents a DivideRequest. */
    class DivideRequest implements IDivideRequest {

        /**
         * Constructs a new DivideRequest.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.IDivideRequest);

        /** DivideRequest num1. */
        public num1: number;

        /** DivideRequest num2. */
        public num2: number;

        /**
         * Creates a new DivideRequest instance using the specified properties.
         * @param [properties] Properties to set
         * @returns DivideRequest instance
         */
        public static create(properties?: calculation.IDivideRequest): calculation.DivideRequest;

        /**
         * Encodes the specified DivideRequest message. Does not implicitly {@link calculation.DivideRequest.verify|verify} messages.
         * @param message DivideRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.IDivideRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified DivideRequest message, length delimited. Does not implicitly {@link calculation.DivideRequest.verify|verify} messages.
         * @param message DivideRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.IDivideRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a DivideRequest message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns DivideRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.DivideRequest;

        /**
         * Decodes a DivideRequest message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns DivideRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.DivideRequest;

        /**
         * Verifies a DivideRequest message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a DivideRequest message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns DivideRequest
         */
        public static fromObject(object: { [k: string]: any }): calculation.DivideRequest;

        /**
         * Creates a plain object from a DivideRequest message. Also converts values to other types if specified.
         * @param message DivideRequest
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.DivideRequest, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this DivideRequest to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for DivideRequest
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a DivideResponse. */
    interface IDivideResponse {

        /** DivideResponse result */
        result?: (number|null);

        /** DivideResponse expression */
        expression?: (string|null);

        /** DivideResponse dividedByZero */
        dividedByZero?: (boolean|null);
    }

    /** Represents a DivideResponse. */
    class DivideResponse implements IDivideResponse {

        /**
         * Constructs a new DivideResponse.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.IDivideResponse);

        /** DivideResponse result. */
        public result: number;

        /** DivideResponse expression. */
        public expression: string;

        /** DivideResponse dividedByZero. */
        public dividedByZero: boolean;

        /**
         * Creates a new DivideResponse instance using the specified properties.
         * @param [properties] Properties to set
         * @returns DivideResponse instance
         */
        public static create(properties?: calculation.IDivideResponse): calculation.DivideResponse;

        /**
         * Encodes the specified DivideResponse message. Does not implicitly {@link calculation.DivideResponse.verify|verify} messages.
         * @param message DivideResponse message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.IDivideResponse, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified DivideResponse message, length delimited. Does not implicitly {@link calculation.DivideResponse.verify|verify} messages.
         * @param message DivideResponse message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.IDivideResponse, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a DivideResponse message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns DivideResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.DivideResponse;

        /**
         * Decodes a DivideResponse message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns DivideResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.DivideResponse;

        /**
         * Verifies a DivideResponse message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a DivideResponse message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns DivideResponse
         */
        public static fromObject(object: { [k: string]: any }): calculation.DivideResponse;

        /**
         * Creates a plain object from a DivideResponse message. Also converts values to other types if specified.
         * @param message DivideResponse
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.DivideResponse, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this DivideResponse to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for DivideResponse
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a FibonacciRequest. */
    interface IFibonacciRequest {

        /** FibonacciRequest count */
        count?: (number|null);
    }

    /** Represents a FibonacciRequest. */
    class FibonacciRequest implements IFibonacciRequest {

        /**
         * Constructs a new FibonacciRequest.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.IFibonacciRequest);

        /** FibonacciRequest count. */
        public count: number;

        /**
         * Creates a new FibonacciRequest instance using the specified properties.
         * @param [properties] Properties to set
         * @returns FibonacciRequest instance
         */
        public static create(properties?: calculation.IFibonacciRequest): calculation.FibonacciRequest;

        /**
         * Encodes the specified FibonacciRequest message. Does not implicitly {@link calculation.FibonacciRequest.verify|verify} messages.
         * @param message FibonacciRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.IFibonacciRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified FibonacciRequest message, length delimited. Does not implicitly {@link calculation.FibonacciRequest.verify|verify} messages.
         * @param message FibonacciRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.IFibonacciRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a FibonacciRequest message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns FibonacciRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.FibonacciRequest;

        /**
         * Decodes a FibonacciRequest message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns FibonacciRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.FibonacciRequest;

        /**
         * Verifies a FibonacciRequest message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a FibonacciRequest message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns FibonacciRequest
         */
        public static fromObject(object: { [k: string]: any }): calculation.FibonacciRequest;

        /**
         * Creates a plain object from a FibonacciRequest message. Also converts values to other types if specified.
         * @param message FibonacciRequest
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.FibonacciRequest, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this FibonacciRequest to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for FibonacciRequest
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a NumberResponse. */
    interface INumberResponse {

        /** NumberResponse index */
        index?: (number|Long|null);

        /** NumberResponse value */
        value?: (number|null);
    }

    /** Represents a NumberResponse. */
    class NumberResponse implements INumberResponse {

        /**
         * Constructs a new NumberResponse.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.INumberResponse);

        /** NumberResponse index. */
        public index: (number|Long);

        /** NumberResponse value. */
        public value: number;

        /**
         * Creates a new NumberResponse instance using the specified properties.
         * @param [properties] Properties to set
         * @returns NumberResponse instance
         */
        public static create(properties?: calculation.INumberResponse): calculation.NumberResponse;

        /**
         * Encodes the specified NumberResponse message. Does not implicitly {@link calculation.NumberResponse.verify|verify} messages.
         * @param message NumberResponse message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.INumberResponse, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified NumberResponse message, length delimited. Does not implicitly {@link calculation.NumberResponse.verify|verify} messages.
         * @param message NumberResponse message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.INumberResponse, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a NumberResponse message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns NumberResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.NumberResponse;

        /**
         * Decodes a NumberResponse message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns NumberResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.NumberResponse;

        /**
         * Verifies a NumberResponse message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a NumberResponse message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns NumberResponse
         */
        public static fromObject(object: { [k: string]: any }): calculation.NumberResponse;

        /**
         * Creates a plain object from a NumberResponse message. Also converts values to other types if specified.
         * @param message NumberResponse
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.NumberResponse, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this NumberResponse to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for NumberResponse
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a ListHistoryRequest. */
    interface IListHistoryRequest {

        /** ListHistoryRequest limit */
        limit?: (number|null);

        /** ListHistoryRequest operation */
        operation?: (string|null);
    }

    /** Represents a ListHistoryRequest. */
    class ListHistoryRequest implements IListHistoryRequest {

        /**
         * Constructs a new ListHistoryRequest.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.IListHistoryRequest);

        /** ListHistoryRequest limit. */
        public limit: number;

        /** ListHistoryRequest operation. */
        public operation: string;

        /**
         * Creates a new ListHistoryRequest instance using the specified properties.
         * @param [properties] Properties to set
         * @returns ListHistoryRequest instance
         */
        public static create(properties?: calculation.IListHistoryRequest): calculation.ListHistoryRequest;

        /**
         * Encodes the specified ListHistoryRequest message. Does not implicitly {@link calculation.ListHistoryRequest.verify|verify} messages.
         * @param message ListHistoryRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.IListHistoryRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified ListHistoryRequest message, length delimited. Does not implicitly {@link calculation.ListHistoryRequest.verify|verify} messages.
         * @param message ListHistoryRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.IListHistoryRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a ListHistoryRequest message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns ListHistoryRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.ListHistoryRequest;

        /**
         * Decodes a ListHistoryRequest message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns ListHistoryRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.ListHistoryRequest;

        /**
         * Verifies a ListHistoryRequest message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a ListHistoryRequest message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns ListHistoryRequest
         */
        public static fromObject(object: { [k: string]: any }): calculation.ListHistoryRequest;

        /**
         * Creates a plain object from a ListHistoryRequest message. Also converts values to other types if specified.
         * @param message ListHistoryRequest
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.ListHistoryRequest, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this ListHistoryRequest to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for ListHistoryRequest
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a CalculationRecord. */
    interface ICalculationRecord {

        /** CalculationRecord operation */
        operation?: (string|null);

        /** CalculationRecord num1 */
        num1?: (number|null);

        /** CalculationRecord num2 */
        num2?: (number|null);

        /** CalculationRecord result */
        result?: (number|null);

        /** CalculationRecord timestamp */
        timestamp?: (number|Long|null);
    }

    /** Represents a CalculationRecord. */
    class CalculationRecord implements ICalculationRecord {

        /**
         * Constructs a new CalculationRecord.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.ICalculationRecord);

        /** CalculationRecord operation. */
        public operation: string;

        /** CalculationRecord num1. */
        public num1: number;

        /** CalculationRecord num2. */
        public num2: number;

        /** CalculationRecord result. */
        public result: number;

        /** CalculationRecord timestamp. */
        public timestamp: (number|Long);

        /**
         * Creates a new CalculationRecord instance using the specified properties.
         * @param [properties] Properties to set
         * @returns CalculationRecord instance
         */
        public static create(properties?: calculation.ICalculationRecord): calculation.CalculationRecord;

        /**
         * Encodes the specified CalculationRecord message. Does not implicitly {@link calculation.CalculationRecord.verify|verify} messages.
         * @param message CalculationRecord message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.ICalculationRecord, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified CalculationRecord message, length delimited. Does not implicitly {@link calculation.CalculationRecord.verify|verify} messages.
         * @param message CalculationRecord message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.ICalculationRecord, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a CalculationRecord message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns CalculationRecord
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.CalculationRecord;

        /**
         * Decodes a CalculationRecord message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns CalculationRecord
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.CalculationRecord;

        /**
         * Verifies a CalculationRecord message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a CalculationRecord message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns CalculationRecord
         */
        public static fromObject(object: { [k: string]: any }): calculation.CalculationRecord;

        /**
         * Creates a plain object from a CalculationRecord message. Also converts values to other types if specified.
         * @param message CalculationRecord
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.CalculationRecord, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this CalculationRecord to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for CalculationRecord
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a NumberRequest. */
    interface INumberRequest {

        /** NumberRequest value */
        value?: (number|null);
    }

    /** Represents a NumberRequest. */
    class NumberRequest implements INumberRequest {

        /**
         * Constructs a new NumberRequest.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.INumberRequest);

        /** NumberRequest value. */
        public value: number;

        /**
         * Creates a new NumberRequest instance using the specified properties.
         * @param [properties] Properties to set
         * @returns NumberRequest instance
         */
        public static create(properties?: calculation.INumberRequest): calculation.NumberRequest;

        /**
         * Encodes the specified NumberRequest message. Does not implicitly {@link calculation.NumberRequest.verify|verify} messages.
         * @param message NumberRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.INumberRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified NumberRequest message, length delimited. Does not implicitly {@link calculation.NumberRequest.verify|verify} messages.
         * @param message NumberRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.INumberRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a NumberRequest message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns NumberRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.NumberRequest;

        /**
         * Decodes a NumberRequest message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns NumberRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.NumberRequest;

        /**
         * Verifies a NumberRequest message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a NumberRequest message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns NumberRequest
         */
        public static fromObject(object: { [k: string]: any }): calculation.NumberRequest;

        /**
         * Creates a plain object from a NumberRequest message. Also converts values to other types if specified.
         * @param message NumberRequest
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.NumberRequest, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this NumberRequest to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for NumberRequest
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a SumResponse. */
    interface ISumResponse {

        /** SumResponse total */
        total?: (number|null);

        /** SumResponse count */
        count?: (number|null);

        /** SumResponse average */
        average?: (number|null);
    }

    /** Represents a SumResponse. */
    class SumResponse implements ISumResponse {

        /**
         * Constructs a new SumResponse.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.ISumResponse);

        /** SumResponse total. */
        public total: number;

        /** SumResponse count. */
        public count: number;

        /** SumResponse average. */
        public average: number;

        /**
         * Creates a new SumResponse instance using the specified properties.
         * @param [properties] Properties to set
         * @returns SumResponse instance
         */
        public static create(properties?: calculation.ISumResponse): calculation.SumResponse;

        /**
         * Encodes the specified SumResponse message. Does not implicitly {@link calculation.SumResponse.verify|verify} messages.
         * @param message SumResponse message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.ISumResponse, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified SumResponse message, length delimited. Does not implicitly {@link calculation.SumResponse.verify|verify} messages.
         * @param message SumResponse message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.ISumResponse, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a SumResponse message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns SumResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.SumResponse;

        /**
         * Decodes a SumResponse message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns SumResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.SumResponse;

        /**
         * Verifies a SumResponse message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a SumResponse message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns SumResponse
         */
        public static fromObject(object: { [k: string]: any }): calculation.SumResponse;

        /**
         * Creates a plain object from a SumResponse message. Also converts values to other types if specified.
         * @param message SumResponse
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.SumResponse, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this SumResponse to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for SumResponse
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a BatchItem. */
    interface IBatchItem {

        /** BatchItem operation */
        operation?: (string|null);

        /** BatchItem num1 */
        num1?: (number|null);

        /** BatchItem num2 */
        num2?: (number|null);
    }

    /** Represents a BatchItem. */
    class BatchItem implements IBatchItem {

        /**
         * Constructs a new BatchItem.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.IBatchItem);

        /** BatchItem operation. */
        public operation: string;

        /** BatchItem num1. */
        public num1: number;

        /** BatchItem num2. */
        public num2: number;

        /**
         * Creates a new BatchItem instance using the specified properties.
         * @param [properties] Properties to set
         * @returns BatchItem instance
         */
        public static create(properties?: calculation.IBatchItem): calculation.BatchItem;

        /**
         * Encodes the specified BatchItem message. Does not implicitly {@link calculation.BatchItem.verify|verify} messages.
         * @param message BatchItem message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.IBatchItem, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified BatchItem message, length delimited. Does not implicitly {@link calculation.BatchItem.verify|verify} messages.
         * @param message BatchItem message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.IBatchItem, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a BatchItem message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns BatchItem
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.BatchItem;

        /**
         * Decodes a BatchItem message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns BatchItem
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.BatchItem;

        /**
         * Verifies a BatchItem message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a BatchItem message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns BatchItem
         */
        public static fromObject(object: { [k: string]: any }): calculation.BatchItem;

        /**
         * Creates a plain object from a BatchItem message. Also converts values to other types if specified.
         * @param message BatchItem
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.BatchItem, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this BatchItem to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for BatchItem
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a BatchResult. */
    interface IBatchResult {

        /** BatchResult items */
        items?: (calculation.IBatchResultItem[]|null);

        /** BatchResult successCount */
        successCount?: (number|null);

        /** BatchResult errorCount */
        errorCount?: (number|null);
    }

    /** Represents a BatchResult. */
    class BatchResult implements IBatchResult {

        /**
         * Constructs a new BatchResult.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.IBatchResult);

        /** BatchResult items. */
        public items: calculation.IBatchResultItem[];

        /** BatchResult successCount. */
        public successCount: number;

        /** BatchResult errorCount. */
        public errorCount: number;

        /**
         * Creates a new BatchResult instance using the specified properties.
         * @param [properties] Properties to set
         * @returns BatchResult instance
         */
        public static create(properties?: calculation.IBatchResult): calculation.BatchResult;

        /**
         * Encodes the specified BatchResult message. Does not implicitly {@link calculation.BatchResult.verify|verify} messages.
         * @param message BatchResult message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.IBatchResult, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified BatchResult message, length delimited. Does not implicitly {@link calculation.BatchResult.verify|verify} messages.
         * @param message BatchResult message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.IBatchResult, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a BatchResult message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns BatchResult
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.BatchResult;

        /**
         * Decodes a BatchResult message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns BatchResult
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.BatchResult;

        /**
         * Verifies a BatchResult message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a BatchResult message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns BatchResult
         */
        public static fromObject(object: { [k: string]: any }): calculation.BatchResult;

        /**
         * Creates a plain object from a BatchResult message. Also converts values to other types if specified.
         * @param message BatchResult
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.BatchResult, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this BatchResult to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for BatchResult
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a BatchResultItem. */
    interface IBatchResultItem {

        /** BatchResultItem operation */
        operation?: (string|null);

        /** BatchResultItem num1 */
        num1?: (number|null);

        /** BatchResultItem num2 */
        num2?: (number|null);

        /** BatchResultItem result */
        result?: (number|null);

        /** BatchResultItem success */
        success?: (boolean|null);

        /** BatchResultItem errorMessage */
        errorMessage?: (string|null);
    }

    /** Represents a BatchResultItem. */
    class BatchResultItem implements IBatchResultItem {

        /**
         * Constructs a new BatchResultItem.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.IBatchResultItem);

        /** BatchResultItem operation. */
        public operation: string;

        /** BatchResultItem num1. */
        public num1: number;

        /** BatchResultItem num2. */
        public num2: number;

        /** BatchResultItem result. */
        public result: number;

        /** BatchResultItem success. */
        public success: boolean;

        /** BatchResultItem errorMessage. */
        public errorMessage: string;

        /**
         * Creates a new BatchResultItem instance using the specified properties.
         * @param [properties] Properties to set
         * @returns BatchResultItem instance
         */
        public static create(properties?: calculation.IBatchResultItem): calculation.BatchResultItem;

        /**
         * Encodes the specified BatchResultItem message. Does not implicitly {@link calculation.BatchResultItem.verify|verify} messages.
         * @param message BatchResultItem message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.IBatchResultItem, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified BatchResultItem message, length delimited. Does not implicitly {@link calculation.BatchResultItem.verify|verify} messages.
         * @param message BatchResultItem message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.IBatchResultItem, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a BatchResultItem message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns BatchResultItem
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.BatchResultItem;

        /**
         * Decodes a BatchResultItem message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns BatchResultItem
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.BatchResultItem;

        /**
         * Verifies a BatchResultItem message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a BatchResultItem message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns BatchResultItem
         */
        public static fromObject(object: { [k: string]: any }): calculation.BatchResultItem;

        /**
         * Creates a plain object from a BatchResultItem message. Also converts values to other types if specified.
         * @param message BatchResultItem
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.BatchResultItem, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this BatchResultItem to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for BatchResultItem
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a CalculateRequest. */
    interface ICalculateRequest {

        /** CalculateRequest expression */
        expression?: (string|null);

        /** CalculateRequest requestId */
        requestId?: (string|null);
    }

    /** Represents a CalculateRequest. */
    class CalculateRequest implements ICalculateRequest {

        /**
         * Constructs a new CalculateRequest.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.ICalculateRequest);

        /** CalculateRequest expression. */
        public expression: string;

        /** CalculateRequest requestId. */
        public requestId: string;

        /**
         * Creates a new CalculateRequest instance using the specified properties.
         * @param [properties] Properties to set
         * @returns CalculateRequest instance
         */
        public static create(properties?: calculation.ICalculateRequest): calculation.CalculateRequest;

        /**
         * Encodes the specified CalculateRequest message. Does not implicitly {@link calculation.CalculateRequest.verify|verify} messages.
         * @param message CalculateRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.ICalculateRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified CalculateRequest message, length delimited. Does not implicitly {@link calculation.CalculateRequest.verify|verify} messages.
         * @param message CalculateRequest message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.ICalculateRequest, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a CalculateRequest message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns CalculateRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.CalculateRequest;

        /**
         * Decodes a CalculateRequest message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns CalculateRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.CalculateRequest;

        /**
         * Verifies a CalculateRequest message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a CalculateRequest message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns CalculateRequest
         */
        public static fromObject(object: { [k: string]: any }): calculation.CalculateRequest;

        /**
         * Creates a plain object from a CalculateRequest message. Also converts values to other types if specified.
         * @param message CalculateRequest
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.CalculateRequest, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this CalculateRequest to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for CalculateRequest
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a CalculateResponse. */
    interface ICalculateResponse {

        /** CalculateResponse requestId */
        requestId?: (string|null);

        /** CalculateResponse result */
        result?: (number|null);

        /** CalculateResponse parsedExpression */
        parsedExpression?: (string|null);

        /** CalculateResponse success */
        success?: (boolean|null);

        /** CalculateResponse errorMessage */
        errorMessage?: (string|null);
    }

    /** Represents a CalculateResponse. */
    class CalculateResponse implements ICalculateResponse {

        /**
         * Constructs a new CalculateResponse.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.ICalculateResponse);

        /** CalculateResponse requestId. */
        public requestId: string;

        /** CalculateResponse result. */
        public result: number;

        /** CalculateResponse parsedExpression. */
        public parsedExpression: string;

        /** CalculateResponse success. */
        public success: boolean;

        /** CalculateResponse errorMessage. */
        public errorMessage: string;

        /**
         * Creates a new CalculateResponse instance using the specified properties.
         * @param [properties] Properties to set
         * @returns CalculateResponse instance
         */
        public static create(properties?: calculation.ICalculateResponse): calculation.CalculateResponse;

        /**
         * Encodes the specified CalculateResponse message. Does not implicitly {@link calculation.CalculateResponse.verify|verify} messages.
         * @param message CalculateResponse message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.ICalculateResponse, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified CalculateResponse message, length delimited. Does not implicitly {@link calculation.CalculateResponse.verify|verify} messages.
         * @param message CalculateResponse message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.ICalculateResponse, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a CalculateResponse message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns CalculateResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.CalculateResponse;

        /**
         * Decodes a CalculateResponse message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns CalculateResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.CalculateResponse;

        /**
         * Verifies a CalculateResponse message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a CalculateResponse message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns CalculateResponse
         */
        public static fromObject(object: { [k: string]: any }): calculation.CalculateResponse;

        /**
         * Creates a plain object from a CalculateResponse message. Also converts values to other types if specified.
         * @param message CalculateResponse
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.CalculateResponse, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this CalculateResponse to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for CalculateResponse
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** Properties of a TransformStep. */
    interface ITransformStep {

        /** TransformStep input */
        input?: (number|null);

        /** TransformStep type */
        type?: (calculation.TransformType|null);

        /** TransformStep param */
        param?: (number|null);
    }

    /** Represents a TransformStep. */
    class TransformStep implements ITransformStep {

        /**
         * Constructs a new TransformStep.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.ITransformStep);

        /** TransformStep input. */
        public input: number;

        /** TransformStep type. */
        public type: calculation.TransformType;

        /** TransformStep param. */
        public param: number;

        /**
         * Creates a new TransformStep instance using the specified properties.
         * @param [properties] Properties to set
         * @returns TransformStep instance
         */
        public static create(properties?: calculation.ITransformStep): calculation.TransformStep;

        /**
         * Encodes the specified TransformStep message. Does not implicitly {@link calculation.TransformStep.verify|verify} messages.
         * @param message TransformStep message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.ITransformStep, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified TransformStep message, length delimited. Does not implicitly {@link calculation.TransformStep.verify|verify} messages.
         * @param message TransformStep message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.ITransformStep, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a TransformStep message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns TransformStep
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.TransformStep;

        /**
         * Decodes a TransformStep message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns TransformStep
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.TransformStep;

        /**
         * Verifies a TransformStep message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a TransformStep message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns TransformStep
         */
        public static fromObject(object: { [k: string]: any }): calculation.TransformStep;

        /**
         * Creates a plain object from a TransformStep message. Also converts values to other types if specified.
         * @param message TransformStep
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.TransformStep, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this TransformStep to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for TransformStep
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    /** TransformType enum. */
    enum TransformType {
        TRANSFORM_UNSPECIFIED = 0,
        TRANSFORM_MULTIPLY = 1,
        TRANSFORM_ADD = 2,
        TRANSFORM_POWER = 3,
        TRANSFORM_SQRT = 4,
        TRANSFORM_ABS = 5
    }

    /** Properties of a TransformResult. */
    interface ITransformResult {

        /** TransformResult input */
        input?: (number|null);

        /** TransformResult output */
        output?: (number|null);

        /** TransformResult type */
        type?: (calculation.TransformType|null);

        /** TransformResult stepIndex */
        stepIndex?: (number|null);
    }

    /** Represents a TransformResult. */
    class TransformResult implements ITransformResult {

        /**
         * Constructs a new TransformResult.
         * @param [properties] Properties to set
         */
        constructor(properties?: calculation.ITransformResult);

        /** TransformResult input. */
        public input: number;

        /** TransformResult output. */
        public output: number;

        /** TransformResult type. */
        public type: calculation.TransformType;

        /** TransformResult stepIndex. */
        public stepIndex: number;

        /**
         * Creates a new TransformResult instance using the specified properties.
         * @param [properties] Properties to set
         * @returns TransformResult instance
         */
        public static create(properties?: calculation.ITransformResult): calculation.TransformResult;

        /**
         * Encodes the specified TransformResult message. Does not implicitly {@link calculation.TransformResult.verify|verify} messages.
         * @param message TransformResult message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: calculation.ITransformResult, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified TransformResult message, length delimited. Does not implicitly {@link calculation.TransformResult.verify|verify} messages.
         * @param message TransformResult message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: calculation.ITransformResult, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a TransformResult message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns TransformResult
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): calculation.TransformResult;

        /**
         * Decodes a TransformResult message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns TransformResult
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): calculation.TransformResult;

        /**
         * Verifies a TransformResult message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a TransformResult message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns TransformResult
         */
        public static fromObject(object: { [k: string]: any }): calculation.TransformResult;

        /**
         * Creates a plain object from a TransformResult message. Also converts values to other types if specified.
         * @param message TransformResult
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: calculation.TransformResult, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this TransformResult to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for TransformResult
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }
}
