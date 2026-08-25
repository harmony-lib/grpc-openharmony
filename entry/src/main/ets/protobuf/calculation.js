/*eslint-disable block-scoped-var, id-length, no-control-regex, no-magic-numbers, no-prototype-builtins, no-redeclare, no-shadow, no-var, sort-vars*/
import $protobuf from '@ohos/protobufjs';
import Long from 'long';
$protobuf.util.Long = Long;
$protobuf.configure();

// Common aliases
const $Reader = $protobuf.Reader, $Writer = $protobuf.Writer, $util = $protobuf.util;

// Exported root namespace
const $root = $protobuf.roots["default"] || ($protobuf.roots["default"] = {});

export const calculation = $root.calculation = (() => {

    /**
     * Namespace calculation.
     * @exports calculation
     * @namespace
     */
    const calculation = {};

    calculation.CalculationService = (function() {

        /**
         * Constructs a new CalculationService service.
         * @memberof calculation
         * @classdesc Represents a CalculationService
         * @extends $protobuf.rpc.Service
         * @constructor
         * @param {$protobuf.RPCImpl} rpcImpl RPC implementation
         * @param {boolean} [requestDelimited=false] Whether requests are length-delimited
         * @param {boolean} [responseDelimited=false] Whether responses are length-delimited
         */
        function CalculationService(rpcImpl, requestDelimited, responseDelimited) {
            $protobuf.rpc.Service.call(this, rpcImpl, requestDelimited, responseDelimited);
        }

        (CalculationService.prototype = Object.create($protobuf.rpc.Service.prototype)).constructor = CalculationService;

        /**
         * Creates new CalculationService service using the specified rpc implementation.
         * @function create
         * @memberof calculation.CalculationService
         * @static
         * @param {$protobuf.RPCImpl} rpcImpl RPC implementation
         * @param {boolean} [requestDelimited=false] Whether requests are length-delimited
         * @param {boolean} [responseDelimited=false] Whether responses are length-delimited
         * @returns {CalculationService} RPC service. Useful where requests and/or responses are streamed.
         */
        CalculationService.create = function create(rpcImpl, requestDelimited, responseDelimited) {
            return new this(rpcImpl, requestDelimited, responseDelimited);
        };

        /**
         * Callback as used by {@link calculation.CalculationService#add}.
         * @memberof calculation.CalculationService
         * @typedef AddCallback
         * @type {function}
         * @param {Error|null} error Error, if any
         * @param {calculation.AddResponse} [response] AddResponse
         */

        /**
         * Calls Add.
         * @function add
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.IAddRequest} request AddRequest message or plain object
         * @param {calculation.CalculationService.AddCallback} callback Node-style callback called with the error, if any, and AddResponse
         * @returns {undefined}
         * @variation 1
         */
        Object.defineProperty(CalculationService.prototype.add = function add(request, callback) {
            return this.rpcCall(add, $root.calculation.AddRequest, $root.calculation.AddResponse, request, callback);
        }, "name", { value: "Add" });

        /**
         * Calls Add.
         * @function add
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.IAddRequest} request AddRequest message or plain object
         * @returns {Promise<calculation.AddResponse>} Promise
         * @variation 2
         */

        /**
         * Callback as used by {@link calculation.CalculationService#subtract}.
         * @memberof calculation.CalculationService
         * @typedef SubtractCallback
         * @type {function}
         * @param {Error|null} error Error, if any
         * @param {calculation.SubtractResponse} [response] SubtractResponse
         */

        /**
         * Calls Subtract.
         * @function subtract
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.ISubtractRequest} request SubtractRequest message or plain object
         * @param {calculation.CalculationService.SubtractCallback} callback Node-style callback called with the error, if any, and SubtractResponse
         * @returns {undefined}
         * @variation 1
         */
        Object.defineProperty(CalculationService.prototype.subtract = function subtract(request, callback) {
            return this.rpcCall(subtract, $root.calculation.SubtractRequest, $root.calculation.SubtractResponse, request, callback);
        }, "name", { value: "Subtract" });

        /**
         * Calls Subtract.
         * @function subtract
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.ISubtractRequest} request SubtractRequest message or plain object
         * @returns {Promise<calculation.SubtractResponse>} Promise
         * @variation 2
         */

        /**
         * Callback as used by {@link calculation.CalculationService#multiply}.
         * @memberof calculation.CalculationService
         * @typedef MultiplyCallback
         * @type {function}
         * @param {Error|null} error Error, if any
         * @param {calculation.MultiplyResponse} [response] MultiplyResponse
         */

        /**
         * Calls Multiply.
         * @function multiply
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.IMultiplyRequest} request MultiplyRequest message or plain object
         * @param {calculation.CalculationService.MultiplyCallback} callback Node-style callback called with the error, if any, and MultiplyResponse
         * @returns {undefined}
         * @variation 1
         */
        Object.defineProperty(CalculationService.prototype.multiply = function multiply(request, callback) {
            return this.rpcCall(multiply, $root.calculation.MultiplyRequest, $root.calculation.MultiplyResponse, request, callback);
        }, "name", { value: "Multiply" });

        /**
         * Calls Multiply.
         * @function multiply
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.IMultiplyRequest} request MultiplyRequest message or plain object
         * @returns {Promise<calculation.MultiplyResponse>} Promise
         * @variation 2
         */

        /**
         * Callback as used by {@link calculation.CalculationService#divide}.
         * @memberof calculation.CalculationService
         * @typedef DivideCallback
         * @type {function}
         * @param {Error|null} error Error, if any
         * @param {calculation.DivideResponse} [response] DivideResponse
         */

        /**
         * Calls Divide.
         * @function divide
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.IDivideRequest} request DivideRequest message or plain object
         * @param {calculation.CalculationService.DivideCallback} callback Node-style callback called with the error, if any, and DivideResponse
         * @returns {undefined}
         * @variation 1
         */
        Object.defineProperty(CalculationService.prototype.divide = function divide(request, callback) {
            return this.rpcCall(divide, $root.calculation.DivideRequest, $root.calculation.DivideResponse, request, callback);
        }, "name", { value: "Divide" });

        /**
         * Calls Divide.
         * @function divide
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.IDivideRequest} request DivideRequest message or plain object
         * @returns {Promise<calculation.DivideResponse>} Promise
         * @variation 2
         */

        /**
         * Callback as used by {@link calculation.CalculationService#fibonacci}.
         * @memberof calculation.CalculationService
         * @typedef FibonacciCallback
         * @type {function}
         * @param {Error|null} error Error, if any
         * @param {calculation.NumberResponse} [response] NumberResponse
         */

        /**
         * Calls Fibonacci.
         * @function fibonacci
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.IFibonacciRequest} request FibonacciRequest message or plain object
         * @param {calculation.CalculationService.FibonacciCallback} callback Node-style callback called with the error, if any, and NumberResponse
         * @returns {undefined}
         * @variation 1
         */
        Object.defineProperty(CalculationService.prototype.fibonacci = function fibonacci(request, callback) {
            return this.rpcCall(fibonacci, $root.calculation.FibonacciRequest, $root.calculation.NumberResponse, request, callback);
        }, "name", { value: "Fibonacci" });

        /**
         * Calls Fibonacci.
         * @function fibonacci
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.IFibonacciRequest} request FibonacciRequest message or plain object
         * @returns {Promise<calculation.NumberResponse>} Promise
         * @variation 2
         */

        /**
         * Callback as used by {@link calculation.CalculationService#listHistory}.
         * @memberof calculation.CalculationService
         * @typedef ListHistoryCallback
         * @type {function}
         * @param {Error|null} error Error, if any
         * @param {calculation.CalculationRecord} [response] CalculationRecord
         */

        /**
         * Calls ListHistory.
         * @function listHistory
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.IListHistoryRequest} request ListHistoryRequest message or plain object
         * @param {calculation.CalculationService.ListHistoryCallback} callback Node-style callback called with the error, if any, and CalculationRecord
         * @returns {undefined}
         * @variation 1
         */
        Object.defineProperty(CalculationService.prototype.listHistory = function listHistory(request, callback) {
            return this.rpcCall(listHistory, $root.calculation.ListHistoryRequest, $root.calculation.CalculationRecord, request, callback);
        }, "name", { value: "ListHistory" });

        /**
         * Calls ListHistory.
         * @function listHistory
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.IListHistoryRequest} request ListHistoryRequest message or plain object
         * @returns {Promise<calculation.CalculationRecord>} Promise
         * @variation 2
         */

        /**
         * Callback as used by {@link calculation.CalculationService#sum}.
         * @memberof calculation.CalculationService
         * @typedef SumCallback
         * @type {function}
         * @param {Error|null} error Error, if any
         * @param {calculation.SumResponse} [response] SumResponse
         */

        /**
         * Calls Sum.
         * @function sum
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.INumberRequest} request NumberRequest message or plain object
         * @param {calculation.CalculationService.SumCallback} callback Node-style callback called with the error, if any, and SumResponse
         * @returns {undefined}
         * @variation 1
         */
        Object.defineProperty(CalculationService.prototype.sum = function sum(request, callback) {
            return this.rpcCall(sum, $root.calculation.NumberRequest, $root.calculation.SumResponse, request, callback);
        }, "name", { value: "Sum" });

        /**
         * Calls Sum.
         * @function sum
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.INumberRequest} request NumberRequest message or plain object
         * @returns {Promise<calculation.SumResponse>} Promise
         * @variation 2
         */

        /**
         * Callback as used by {@link calculation.CalculationService#batchCalculate}.
         * @memberof calculation.CalculationService
         * @typedef BatchCalculateCallback
         * @type {function}
         * @param {Error|null} error Error, if any
         * @param {calculation.BatchResult} [response] BatchResult
         */

        /**
         * Calls BatchCalculate.
         * @function batchCalculate
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.IBatchItem} request BatchItem message or plain object
         * @param {calculation.CalculationService.BatchCalculateCallback} callback Node-style callback called with the error, if any, and BatchResult
         * @returns {undefined}
         * @variation 1
         */
        Object.defineProperty(CalculationService.prototype.batchCalculate = function batchCalculate(request, callback) {
            return this.rpcCall(batchCalculate, $root.calculation.BatchItem, $root.calculation.BatchResult, request, callback);
        }, "name", { value: "BatchCalculate" });

        /**
         * Calls BatchCalculate.
         * @function batchCalculate
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.IBatchItem} request BatchItem message or plain object
         * @returns {Promise<calculation.BatchResult>} Promise
         * @variation 2
         */

        /**
         * Callback as used by {@link calculation.CalculationService#realtimeCalculate}.
         * @memberof calculation.CalculationService
         * @typedef RealtimeCalculateCallback
         * @type {function}
         * @param {Error|null} error Error, if any
         * @param {calculation.CalculateResponse} [response] CalculateResponse
         */

        /**
         * Calls RealtimeCalculate.
         * @function realtimeCalculate
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.ICalculateRequest} request CalculateRequest message or plain object
         * @param {calculation.CalculationService.RealtimeCalculateCallback} callback Node-style callback called with the error, if any, and CalculateResponse
         * @returns {undefined}
         * @variation 1
         */
        Object.defineProperty(CalculationService.prototype.realtimeCalculate = function realtimeCalculate(request, callback) {
            return this.rpcCall(realtimeCalculate, $root.calculation.CalculateRequest, $root.calculation.CalculateResponse, request, callback);
        }, "name", { value: "RealtimeCalculate" });

        /**
         * Calls RealtimeCalculate.
         * @function realtimeCalculate
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.ICalculateRequest} request CalculateRequest message or plain object
         * @returns {Promise<calculation.CalculateResponse>} Promise
         * @variation 2
         */

        /**
         * Callback as used by {@link calculation.CalculationService#transformPipeline}.
         * @memberof calculation.CalculationService
         * @typedef TransformPipelineCallback
         * @type {function}
         * @param {Error|null} error Error, if any
         * @param {calculation.TransformResult} [response] TransformResult
         */

        /**
         * Calls TransformPipeline.
         * @function transformPipeline
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.ITransformStep} request TransformStep message or plain object
         * @param {calculation.CalculationService.TransformPipelineCallback} callback Node-style callback called with the error, if any, and TransformResult
         * @returns {undefined}
         * @variation 1
         */
        Object.defineProperty(CalculationService.prototype.transformPipeline = function transformPipeline(request, callback) {
            return this.rpcCall(transformPipeline, $root.calculation.TransformStep, $root.calculation.TransformResult, request, callback);
        }, "name", { value: "TransformPipeline" });

        /**
         * Calls TransformPipeline.
         * @function transformPipeline
         * @memberof calculation.CalculationService
         * @instance
         * @param {calculation.ITransformStep} request TransformStep message or plain object
         * @returns {Promise<calculation.TransformResult>} Promise
         * @variation 2
         */

        return CalculationService;
    })();

    calculation.AddRequest = (function() {

        /**
         * Properties of an AddRequest.
         * @memberof calculation
         * @interface IAddRequest
         * @property {number|null} [num1] AddRequest num1
         * @property {number|null} [num2] AddRequest num2
         */

        /**
         * Constructs a new AddRequest.
         * @memberof calculation
         * @classdesc Represents an AddRequest.
         * @implements IAddRequest
         * @constructor
         * @param {calculation.IAddRequest=} [properties] Properties to set
         */
        function AddRequest(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * AddRequest num1.
         * @member {number} num1
         * @memberof calculation.AddRequest
         * @instance
         */
        AddRequest.prototype.num1 = 0;

        /**
         * AddRequest num2.
         * @member {number} num2
         * @memberof calculation.AddRequest
         * @instance
         */
        AddRequest.prototype.num2 = 0;

        /**
         * Creates a new AddRequest instance using the specified properties.
         * @function create
         * @memberof calculation.AddRequest
         * @static
         * @param {calculation.IAddRequest=} [properties] Properties to set
         * @returns {calculation.AddRequest} AddRequest instance
         */
        AddRequest.create = function create(properties) {
            return new AddRequest(properties);
        };

        /**
         * Encodes the specified AddRequest message. Does not implicitly {@link calculation.AddRequest.verify|verify} messages.
         * @function encode
         * @memberof calculation.AddRequest
         * @static
         * @param {calculation.IAddRequest} message AddRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        AddRequest.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.num1 != null && Object.hasOwnProperty.call(message, "num1"))
                writer.uint32(/* id 1, wireType 1 =*/9).double(message.num1);
            if (message.num2 != null && Object.hasOwnProperty.call(message, "num2"))
                writer.uint32(/* id 2, wireType 1 =*/17).double(message.num2);
            return writer;
        };

        /**
         * Encodes the specified AddRequest message, length delimited. Does not implicitly {@link calculation.AddRequest.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.AddRequest
         * @static
         * @param {calculation.IAddRequest} message AddRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        AddRequest.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes an AddRequest message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.AddRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.AddRequest} AddRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        AddRequest.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.AddRequest();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.num1 = reader.double();
                        break;
                    }
                case 2: {
                        message.num2 = reader.double();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes an AddRequest message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.AddRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.AddRequest} AddRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        AddRequest.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies an AddRequest message.
         * @function verify
         * @memberof calculation.AddRequest
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        AddRequest.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.num1 != null && message.hasOwnProperty("num1"))
                if (typeof message.num1 !== "number")
                    return "num1: number expected";
            if (message.num2 != null && message.hasOwnProperty("num2"))
                if (typeof message.num2 !== "number")
                    return "num2: number expected";
            return null;
        };

        /**
         * Creates an AddRequest message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.AddRequest
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.AddRequest} AddRequest
         */
        AddRequest.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.AddRequest)
                return object;
            let message = new $root.calculation.AddRequest();
            if (object.num1 != null)
                message.num1 = Number(object.num1);
            if (object.num2 != null)
                message.num2 = Number(object.num2);
            return message;
        };

        /**
         * Creates a plain object from an AddRequest message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.AddRequest
         * @static
         * @param {calculation.AddRequest} message AddRequest
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        AddRequest.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.num1 = 0;
                object.num2 = 0;
            }
            if (message.num1 != null && message.hasOwnProperty("num1"))
                object.num1 = options.json && !isFinite(message.num1) ? String(message.num1) : message.num1;
            if (message.num2 != null && message.hasOwnProperty("num2"))
                object.num2 = options.json && !isFinite(message.num2) ? String(message.num2) : message.num2;
            return object;
        };

        /**
         * Converts this AddRequest to JSON.
         * @function toJSON
         * @memberof calculation.AddRequest
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        AddRequest.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for AddRequest
         * @function getTypeUrl
         * @memberof calculation.AddRequest
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        AddRequest.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.AddRequest";
        };

        return AddRequest;
    })();

    calculation.AddResponse = (function() {

        /**
         * Properties of an AddResponse.
         * @memberof calculation
         * @interface IAddResponse
         * @property {number|null} [result] AddResponse result
         * @property {string|null} [expression] AddResponse expression
         */

        /**
         * Constructs a new AddResponse.
         * @memberof calculation
         * @classdesc Represents an AddResponse.
         * @implements IAddResponse
         * @constructor
         * @param {calculation.IAddResponse=} [properties] Properties to set
         */
        function AddResponse(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * AddResponse result.
         * @member {number} result
         * @memberof calculation.AddResponse
         * @instance
         */
        AddResponse.prototype.result = 0;

        /**
         * AddResponse expression.
         * @member {string} expression
         * @memberof calculation.AddResponse
         * @instance
         */
        AddResponse.prototype.expression = "";

        /**
         * Creates a new AddResponse instance using the specified properties.
         * @function create
         * @memberof calculation.AddResponse
         * @static
         * @param {calculation.IAddResponse=} [properties] Properties to set
         * @returns {calculation.AddResponse} AddResponse instance
         */
        AddResponse.create = function create(properties) {
            return new AddResponse(properties);
        };

        /**
         * Encodes the specified AddResponse message. Does not implicitly {@link calculation.AddResponse.verify|verify} messages.
         * @function encode
         * @memberof calculation.AddResponse
         * @static
         * @param {calculation.IAddResponse} message AddResponse message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        AddResponse.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.result != null && Object.hasOwnProperty.call(message, "result"))
                writer.uint32(/* id 1, wireType 1 =*/9).double(message.result);
            if (message.expression != null && Object.hasOwnProperty.call(message, "expression"))
                writer.uint32(/* id 2, wireType 2 =*/18).string(message.expression);
            return writer;
        };

        /**
         * Encodes the specified AddResponse message, length delimited. Does not implicitly {@link calculation.AddResponse.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.AddResponse
         * @static
         * @param {calculation.IAddResponse} message AddResponse message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        AddResponse.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes an AddResponse message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.AddResponse
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.AddResponse} AddResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        AddResponse.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.AddResponse();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.result = reader.double();
                        break;
                    }
                case 2: {
                        message.expression = reader.string();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes an AddResponse message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.AddResponse
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.AddResponse} AddResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        AddResponse.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies an AddResponse message.
         * @function verify
         * @memberof calculation.AddResponse
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        AddResponse.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.result != null && message.hasOwnProperty("result"))
                if (typeof message.result !== "number")
                    return "result: number expected";
            if (message.expression != null && message.hasOwnProperty("expression"))
                if (!$util.isString(message.expression))
                    return "expression: string expected";
            return null;
        };

        /**
         * Creates an AddResponse message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.AddResponse
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.AddResponse} AddResponse
         */
        AddResponse.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.AddResponse)
                return object;
            let message = new $root.calculation.AddResponse();
            if (object.result != null)
                message.result = Number(object.result);
            if (object.expression != null)
                message.expression = String(object.expression);
            return message;
        };

        /**
         * Creates a plain object from an AddResponse message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.AddResponse
         * @static
         * @param {calculation.AddResponse} message AddResponse
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        AddResponse.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.result = 0;
                object.expression = "";
            }
            if (message.result != null && message.hasOwnProperty("result"))
                object.result = options.json && !isFinite(message.result) ? String(message.result) : message.result;
            if (message.expression != null && message.hasOwnProperty("expression"))
                object.expression = message.expression;
            return object;
        };

        /**
         * Converts this AddResponse to JSON.
         * @function toJSON
         * @memberof calculation.AddResponse
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        AddResponse.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for AddResponse
         * @function getTypeUrl
         * @memberof calculation.AddResponse
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        AddResponse.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.AddResponse";
        };

        return AddResponse;
    })();

    calculation.SubtractRequest = (function() {

        /**
         * Properties of a SubtractRequest.
         * @memberof calculation
         * @interface ISubtractRequest
         * @property {number|null} [num1] SubtractRequest num1
         * @property {number|null} [num2] SubtractRequest num2
         */

        /**
         * Constructs a new SubtractRequest.
         * @memberof calculation
         * @classdesc Represents a SubtractRequest.
         * @implements ISubtractRequest
         * @constructor
         * @param {calculation.ISubtractRequest=} [properties] Properties to set
         */
        function SubtractRequest(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * SubtractRequest num1.
         * @member {number} num1
         * @memberof calculation.SubtractRequest
         * @instance
         */
        SubtractRequest.prototype.num1 = 0;

        /**
         * SubtractRequest num2.
         * @member {number} num2
         * @memberof calculation.SubtractRequest
         * @instance
         */
        SubtractRequest.prototype.num2 = 0;

        /**
         * Creates a new SubtractRequest instance using the specified properties.
         * @function create
         * @memberof calculation.SubtractRequest
         * @static
         * @param {calculation.ISubtractRequest=} [properties] Properties to set
         * @returns {calculation.SubtractRequest} SubtractRequest instance
         */
        SubtractRequest.create = function create(properties) {
            return new SubtractRequest(properties);
        };

        /**
         * Encodes the specified SubtractRequest message. Does not implicitly {@link calculation.SubtractRequest.verify|verify} messages.
         * @function encode
         * @memberof calculation.SubtractRequest
         * @static
         * @param {calculation.ISubtractRequest} message SubtractRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        SubtractRequest.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.num1 != null && Object.hasOwnProperty.call(message, "num1"))
                writer.uint32(/* id 1, wireType 1 =*/9).double(message.num1);
            if (message.num2 != null && Object.hasOwnProperty.call(message, "num2"))
                writer.uint32(/* id 2, wireType 1 =*/17).double(message.num2);
            return writer;
        };

        /**
         * Encodes the specified SubtractRequest message, length delimited. Does not implicitly {@link calculation.SubtractRequest.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.SubtractRequest
         * @static
         * @param {calculation.ISubtractRequest} message SubtractRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        SubtractRequest.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a SubtractRequest message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.SubtractRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.SubtractRequest} SubtractRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        SubtractRequest.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.SubtractRequest();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.num1 = reader.double();
                        break;
                    }
                case 2: {
                        message.num2 = reader.double();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a SubtractRequest message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.SubtractRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.SubtractRequest} SubtractRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        SubtractRequest.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a SubtractRequest message.
         * @function verify
         * @memberof calculation.SubtractRequest
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        SubtractRequest.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.num1 != null && message.hasOwnProperty("num1"))
                if (typeof message.num1 !== "number")
                    return "num1: number expected";
            if (message.num2 != null && message.hasOwnProperty("num2"))
                if (typeof message.num2 !== "number")
                    return "num2: number expected";
            return null;
        };

        /**
         * Creates a SubtractRequest message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.SubtractRequest
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.SubtractRequest} SubtractRequest
         */
        SubtractRequest.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.SubtractRequest)
                return object;
            let message = new $root.calculation.SubtractRequest();
            if (object.num1 != null)
                message.num1 = Number(object.num1);
            if (object.num2 != null)
                message.num2 = Number(object.num2);
            return message;
        };

        /**
         * Creates a plain object from a SubtractRequest message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.SubtractRequest
         * @static
         * @param {calculation.SubtractRequest} message SubtractRequest
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        SubtractRequest.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.num1 = 0;
                object.num2 = 0;
            }
            if (message.num1 != null && message.hasOwnProperty("num1"))
                object.num1 = options.json && !isFinite(message.num1) ? String(message.num1) : message.num1;
            if (message.num2 != null && message.hasOwnProperty("num2"))
                object.num2 = options.json && !isFinite(message.num2) ? String(message.num2) : message.num2;
            return object;
        };

        /**
         * Converts this SubtractRequest to JSON.
         * @function toJSON
         * @memberof calculation.SubtractRequest
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        SubtractRequest.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for SubtractRequest
         * @function getTypeUrl
         * @memberof calculation.SubtractRequest
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        SubtractRequest.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.SubtractRequest";
        };

        return SubtractRequest;
    })();

    calculation.SubtractResponse = (function() {

        /**
         * Properties of a SubtractResponse.
         * @memberof calculation
         * @interface ISubtractResponse
         * @property {number|null} [result] SubtractResponse result
         * @property {string|null} [expression] SubtractResponse expression
         */

        /**
         * Constructs a new SubtractResponse.
         * @memberof calculation
         * @classdesc Represents a SubtractResponse.
         * @implements ISubtractResponse
         * @constructor
         * @param {calculation.ISubtractResponse=} [properties] Properties to set
         */
        function SubtractResponse(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * SubtractResponse result.
         * @member {number} result
         * @memberof calculation.SubtractResponse
         * @instance
         */
        SubtractResponse.prototype.result = 0;

        /**
         * SubtractResponse expression.
         * @member {string} expression
         * @memberof calculation.SubtractResponse
         * @instance
         */
        SubtractResponse.prototype.expression = "";

        /**
         * Creates a new SubtractResponse instance using the specified properties.
         * @function create
         * @memberof calculation.SubtractResponse
         * @static
         * @param {calculation.ISubtractResponse=} [properties] Properties to set
         * @returns {calculation.SubtractResponse} SubtractResponse instance
         */
        SubtractResponse.create = function create(properties) {
            return new SubtractResponse(properties);
        };

        /**
         * Encodes the specified SubtractResponse message. Does not implicitly {@link calculation.SubtractResponse.verify|verify} messages.
         * @function encode
         * @memberof calculation.SubtractResponse
         * @static
         * @param {calculation.ISubtractResponse} message SubtractResponse message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        SubtractResponse.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.result != null && Object.hasOwnProperty.call(message, "result"))
                writer.uint32(/* id 1, wireType 1 =*/9).double(message.result);
            if (message.expression != null && Object.hasOwnProperty.call(message, "expression"))
                writer.uint32(/* id 2, wireType 2 =*/18).string(message.expression);
            return writer;
        };

        /**
         * Encodes the specified SubtractResponse message, length delimited. Does not implicitly {@link calculation.SubtractResponse.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.SubtractResponse
         * @static
         * @param {calculation.ISubtractResponse} message SubtractResponse message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        SubtractResponse.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a SubtractResponse message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.SubtractResponse
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.SubtractResponse} SubtractResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        SubtractResponse.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.SubtractResponse();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.result = reader.double();
                        break;
                    }
                case 2: {
                        message.expression = reader.string();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a SubtractResponse message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.SubtractResponse
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.SubtractResponse} SubtractResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        SubtractResponse.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a SubtractResponse message.
         * @function verify
         * @memberof calculation.SubtractResponse
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        SubtractResponse.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.result != null && message.hasOwnProperty("result"))
                if (typeof message.result !== "number")
                    return "result: number expected";
            if (message.expression != null && message.hasOwnProperty("expression"))
                if (!$util.isString(message.expression))
                    return "expression: string expected";
            return null;
        };

        /**
         * Creates a SubtractResponse message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.SubtractResponse
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.SubtractResponse} SubtractResponse
         */
        SubtractResponse.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.SubtractResponse)
                return object;
            let message = new $root.calculation.SubtractResponse();
            if (object.result != null)
                message.result = Number(object.result);
            if (object.expression != null)
                message.expression = String(object.expression);
            return message;
        };

        /**
         * Creates a plain object from a SubtractResponse message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.SubtractResponse
         * @static
         * @param {calculation.SubtractResponse} message SubtractResponse
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        SubtractResponse.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.result = 0;
                object.expression = "";
            }
            if (message.result != null && message.hasOwnProperty("result"))
                object.result = options.json && !isFinite(message.result) ? String(message.result) : message.result;
            if (message.expression != null && message.hasOwnProperty("expression"))
                object.expression = message.expression;
            return object;
        };

        /**
         * Converts this SubtractResponse to JSON.
         * @function toJSON
         * @memberof calculation.SubtractResponse
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        SubtractResponse.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for SubtractResponse
         * @function getTypeUrl
         * @memberof calculation.SubtractResponse
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        SubtractResponse.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.SubtractResponse";
        };

        return SubtractResponse;
    })();

    calculation.MultiplyRequest = (function() {

        /**
         * Properties of a MultiplyRequest.
         * @memberof calculation
         * @interface IMultiplyRequest
         * @property {number|null} [num1] MultiplyRequest num1
         * @property {number|null} [num2] MultiplyRequest num2
         */

        /**
         * Constructs a new MultiplyRequest.
         * @memberof calculation
         * @classdesc Represents a MultiplyRequest.
         * @implements IMultiplyRequest
         * @constructor
         * @param {calculation.IMultiplyRequest=} [properties] Properties to set
         */
        function MultiplyRequest(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * MultiplyRequest num1.
         * @member {number} num1
         * @memberof calculation.MultiplyRequest
         * @instance
         */
        MultiplyRequest.prototype.num1 = 0;

        /**
         * MultiplyRequest num2.
         * @member {number} num2
         * @memberof calculation.MultiplyRequest
         * @instance
         */
        MultiplyRequest.prototype.num2 = 0;

        /**
         * Creates a new MultiplyRequest instance using the specified properties.
         * @function create
         * @memberof calculation.MultiplyRequest
         * @static
         * @param {calculation.IMultiplyRequest=} [properties] Properties to set
         * @returns {calculation.MultiplyRequest} MultiplyRequest instance
         */
        MultiplyRequest.create = function create(properties) {
            return new MultiplyRequest(properties);
        };

        /**
         * Encodes the specified MultiplyRequest message. Does not implicitly {@link calculation.MultiplyRequest.verify|verify} messages.
         * @function encode
         * @memberof calculation.MultiplyRequest
         * @static
         * @param {calculation.IMultiplyRequest} message MultiplyRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        MultiplyRequest.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.num1 != null && Object.hasOwnProperty.call(message, "num1"))
                writer.uint32(/* id 1, wireType 1 =*/9).double(message.num1);
            if (message.num2 != null && Object.hasOwnProperty.call(message, "num2"))
                writer.uint32(/* id 2, wireType 1 =*/17).double(message.num2);
            return writer;
        };

        /**
         * Encodes the specified MultiplyRequest message, length delimited. Does not implicitly {@link calculation.MultiplyRequest.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.MultiplyRequest
         * @static
         * @param {calculation.IMultiplyRequest} message MultiplyRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        MultiplyRequest.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a MultiplyRequest message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.MultiplyRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.MultiplyRequest} MultiplyRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        MultiplyRequest.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.MultiplyRequest();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.num1 = reader.double();
                        break;
                    }
                case 2: {
                        message.num2 = reader.double();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a MultiplyRequest message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.MultiplyRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.MultiplyRequest} MultiplyRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        MultiplyRequest.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a MultiplyRequest message.
         * @function verify
         * @memberof calculation.MultiplyRequest
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        MultiplyRequest.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.num1 != null && message.hasOwnProperty("num1"))
                if (typeof message.num1 !== "number")
                    return "num1: number expected";
            if (message.num2 != null && message.hasOwnProperty("num2"))
                if (typeof message.num2 !== "number")
                    return "num2: number expected";
            return null;
        };

        /**
         * Creates a MultiplyRequest message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.MultiplyRequest
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.MultiplyRequest} MultiplyRequest
         */
        MultiplyRequest.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.MultiplyRequest)
                return object;
            let message = new $root.calculation.MultiplyRequest();
            if (object.num1 != null)
                message.num1 = Number(object.num1);
            if (object.num2 != null)
                message.num2 = Number(object.num2);
            return message;
        };

        /**
         * Creates a plain object from a MultiplyRequest message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.MultiplyRequest
         * @static
         * @param {calculation.MultiplyRequest} message MultiplyRequest
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        MultiplyRequest.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.num1 = 0;
                object.num2 = 0;
            }
            if (message.num1 != null && message.hasOwnProperty("num1"))
                object.num1 = options.json && !isFinite(message.num1) ? String(message.num1) : message.num1;
            if (message.num2 != null && message.hasOwnProperty("num2"))
                object.num2 = options.json && !isFinite(message.num2) ? String(message.num2) : message.num2;
            return object;
        };

        /**
         * Converts this MultiplyRequest to JSON.
         * @function toJSON
         * @memberof calculation.MultiplyRequest
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        MultiplyRequest.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for MultiplyRequest
         * @function getTypeUrl
         * @memberof calculation.MultiplyRequest
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        MultiplyRequest.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.MultiplyRequest";
        };

        return MultiplyRequest;
    })();

    calculation.MultiplyResponse = (function() {

        /**
         * Properties of a MultiplyResponse.
         * @memberof calculation
         * @interface IMultiplyResponse
         * @property {number|null} [result] MultiplyResponse result
         * @property {string|null} [expression] MultiplyResponse expression
         */

        /**
         * Constructs a new MultiplyResponse.
         * @memberof calculation
         * @classdesc Represents a MultiplyResponse.
         * @implements IMultiplyResponse
         * @constructor
         * @param {calculation.IMultiplyResponse=} [properties] Properties to set
         */
        function MultiplyResponse(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * MultiplyResponse result.
         * @member {number} result
         * @memberof calculation.MultiplyResponse
         * @instance
         */
        MultiplyResponse.prototype.result = 0;

        /**
         * MultiplyResponse expression.
         * @member {string} expression
         * @memberof calculation.MultiplyResponse
         * @instance
         */
        MultiplyResponse.prototype.expression = "";

        /**
         * Creates a new MultiplyResponse instance using the specified properties.
         * @function create
         * @memberof calculation.MultiplyResponse
         * @static
         * @param {calculation.IMultiplyResponse=} [properties] Properties to set
         * @returns {calculation.MultiplyResponse} MultiplyResponse instance
         */
        MultiplyResponse.create = function create(properties) {
            return new MultiplyResponse(properties);
        };

        /**
         * Encodes the specified MultiplyResponse message. Does not implicitly {@link calculation.MultiplyResponse.verify|verify} messages.
         * @function encode
         * @memberof calculation.MultiplyResponse
         * @static
         * @param {calculation.IMultiplyResponse} message MultiplyResponse message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        MultiplyResponse.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.result != null && Object.hasOwnProperty.call(message, "result"))
                writer.uint32(/* id 1, wireType 1 =*/9).double(message.result);
            if (message.expression != null && Object.hasOwnProperty.call(message, "expression"))
                writer.uint32(/* id 2, wireType 2 =*/18).string(message.expression);
            return writer;
        };

        /**
         * Encodes the specified MultiplyResponse message, length delimited. Does not implicitly {@link calculation.MultiplyResponse.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.MultiplyResponse
         * @static
         * @param {calculation.IMultiplyResponse} message MultiplyResponse message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        MultiplyResponse.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a MultiplyResponse message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.MultiplyResponse
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.MultiplyResponse} MultiplyResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        MultiplyResponse.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.MultiplyResponse();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.result = reader.double();
                        break;
                    }
                case 2: {
                        message.expression = reader.string();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a MultiplyResponse message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.MultiplyResponse
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.MultiplyResponse} MultiplyResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        MultiplyResponse.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a MultiplyResponse message.
         * @function verify
         * @memberof calculation.MultiplyResponse
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        MultiplyResponse.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.result != null && message.hasOwnProperty("result"))
                if (typeof message.result !== "number")
                    return "result: number expected";
            if (message.expression != null && message.hasOwnProperty("expression"))
                if (!$util.isString(message.expression))
                    return "expression: string expected";
            return null;
        };

        /**
         * Creates a MultiplyResponse message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.MultiplyResponse
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.MultiplyResponse} MultiplyResponse
         */
        MultiplyResponse.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.MultiplyResponse)
                return object;
            let message = new $root.calculation.MultiplyResponse();
            if (object.result != null)
                message.result = Number(object.result);
            if (object.expression != null)
                message.expression = String(object.expression);
            return message;
        };

        /**
         * Creates a plain object from a MultiplyResponse message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.MultiplyResponse
         * @static
         * @param {calculation.MultiplyResponse} message MultiplyResponse
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        MultiplyResponse.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.result = 0;
                object.expression = "";
            }
            if (message.result != null && message.hasOwnProperty("result"))
                object.result = options.json && !isFinite(message.result) ? String(message.result) : message.result;
            if (message.expression != null && message.hasOwnProperty("expression"))
                object.expression = message.expression;
            return object;
        };

        /**
         * Converts this MultiplyResponse to JSON.
         * @function toJSON
         * @memberof calculation.MultiplyResponse
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        MultiplyResponse.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for MultiplyResponse
         * @function getTypeUrl
         * @memberof calculation.MultiplyResponse
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        MultiplyResponse.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.MultiplyResponse";
        };

        return MultiplyResponse;
    })();

    calculation.DivideRequest = (function() {

        /**
         * Properties of a DivideRequest.
         * @memberof calculation
         * @interface IDivideRequest
         * @property {number|null} [num1] DivideRequest num1
         * @property {number|null} [num2] DivideRequest num2
         */

        /**
         * Constructs a new DivideRequest.
         * @memberof calculation
         * @classdesc Represents a DivideRequest.
         * @implements IDivideRequest
         * @constructor
         * @param {calculation.IDivideRequest=} [properties] Properties to set
         */
        function DivideRequest(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * DivideRequest num1.
         * @member {number} num1
         * @memberof calculation.DivideRequest
         * @instance
         */
        DivideRequest.prototype.num1 = 0;

        /**
         * DivideRequest num2.
         * @member {number} num2
         * @memberof calculation.DivideRequest
         * @instance
         */
        DivideRequest.prototype.num2 = 0;

        /**
         * Creates a new DivideRequest instance using the specified properties.
         * @function create
         * @memberof calculation.DivideRequest
         * @static
         * @param {calculation.IDivideRequest=} [properties] Properties to set
         * @returns {calculation.DivideRequest} DivideRequest instance
         */
        DivideRequest.create = function create(properties) {
            return new DivideRequest(properties);
        };

        /**
         * Encodes the specified DivideRequest message. Does not implicitly {@link calculation.DivideRequest.verify|verify} messages.
         * @function encode
         * @memberof calculation.DivideRequest
         * @static
         * @param {calculation.IDivideRequest} message DivideRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        DivideRequest.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.num1 != null && Object.hasOwnProperty.call(message, "num1"))
                writer.uint32(/* id 1, wireType 1 =*/9).double(message.num1);
            if (message.num2 != null && Object.hasOwnProperty.call(message, "num2"))
                writer.uint32(/* id 2, wireType 1 =*/17).double(message.num2);
            return writer;
        };

        /**
         * Encodes the specified DivideRequest message, length delimited. Does not implicitly {@link calculation.DivideRequest.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.DivideRequest
         * @static
         * @param {calculation.IDivideRequest} message DivideRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        DivideRequest.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a DivideRequest message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.DivideRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.DivideRequest} DivideRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        DivideRequest.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.DivideRequest();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.num1 = reader.double();
                        break;
                    }
                case 2: {
                        message.num2 = reader.double();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a DivideRequest message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.DivideRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.DivideRequest} DivideRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        DivideRequest.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a DivideRequest message.
         * @function verify
         * @memberof calculation.DivideRequest
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        DivideRequest.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.num1 != null && message.hasOwnProperty("num1"))
                if (typeof message.num1 !== "number")
                    return "num1: number expected";
            if (message.num2 != null && message.hasOwnProperty("num2"))
                if (typeof message.num2 !== "number")
                    return "num2: number expected";
            return null;
        };

        /**
         * Creates a DivideRequest message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.DivideRequest
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.DivideRequest} DivideRequest
         */
        DivideRequest.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.DivideRequest)
                return object;
            let message = new $root.calculation.DivideRequest();
            if (object.num1 != null)
                message.num1 = Number(object.num1);
            if (object.num2 != null)
                message.num2 = Number(object.num2);
            return message;
        };

        /**
         * Creates a plain object from a DivideRequest message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.DivideRequest
         * @static
         * @param {calculation.DivideRequest} message DivideRequest
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        DivideRequest.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.num1 = 0;
                object.num2 = 0;
            }
            if (message.num1 != null && message.hasOwnProperty("num1"))
                object.num1 = options.json && !isFinite(message.num1) ? String(message.num1) : message.num1;
            if (message.num2 != null && message.hasOwnProperty("num2"))
                object.num2 = options.json && !isFinite(message.num2) ? String(message.num2) : message.num2;
            return object;
        };

        /**
         * Converts this DivideRequest to JSON.
         * @function toJSON
         * @memberof calculation.DivideRequest
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        DivideRequest.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for DivideRequest
         * @function getTypeUrl
         * @memberof calculation.DivideRequest
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        DivideRequest.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.DivideRequest";
        };

        return DivideRequest;
    })();

    calculation.DivideResponse = (function() {

        /**
         * Properties of a DivideResponse.
         * @memberof calculation
         * @interface IDivideResponse
         * @property {number|null} [result] DivideResponse result
         * @property {string|null} [expression] DivideResponse expression
         * @property {boolean|null} [dividedByZero] DivideResponse dividedByZero
         */

        /**
         * Constructs a new DivideResponse.
         * @memberof calculation
         * @classdesc Represents a DivideResponse.
         * @implements IDivideResponse
         * @constructor
         * @param {calculation.IDivideResponse=} [properties] Properties to set
         */
        function DivideResponse(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * DivideResponse result.
         * @member {number} result
         * @memberof calculation.DivideResponse
         * @instance
         */
        DivideResponse.prototype.result = 0;

        /**
         * DivideResponse expression.
         * @member {string} expression
         * @memberof calculation.DivideResponse
         * @instance
         */
        DivideResponse.prototype.expression = "";

        /**
         * DivideResponse dividedByZero.
         * @member {boolean} dividedByZero
         * @memberof calculation.DivideResponse
         * @instance
         */
        DivideResponse.prototype.dividedByZero = false;

        /**
         * Creates a new DivideResponse instance using the specified properties.
         * @function create
         * @memberof calculation.DivideResponse
         * @static
         * @param {calculation.IDivideResponse=} [properties] Properties to set
         * @returns {calculation.DivideResponse} DivideResponse instance
         */
        DivideResponse.create = function create(properties) {
            return new DivideResponse(properties);
        };

        /**
         * Encodes the specified DivideResponse message. Does not implicitly {@link calculation.DivideResponse.verify|verify} messages.
         * @function encode
         * @memberof calculation.DivideResponse
         * @static
         * @param {calculation.IDivideResponse} message DivideResponse message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        DivideResponse.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.result != null && Object.hasOwnProperty.call(message, "result"))
                writer.uint32(/* id 1, wireType 1 =*/9).double(message.result);
            if (message.expression != null && Object.hasOwnProperty.call(message, "expression"))
                writer.uint32(/* id 2, wireType 2 =*/18).string(message.expression);
            if (message.dividedByZero != null && Object.hasOwnProperty.call(message, "dividedByZero"))
                writer.uint32(/* id 3, wireType 0 =*/24).bool(message.dividedByZero);
            return writer;
        };

        /**
         * Encodes the specified DivideResponse message, length delimited. Does not implicitly {@link calculation.DivideResponse.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.DivideResponse
         * @static
         * @param {calculation.IDivideResponse} message DivideResponse message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        DivideResponse.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a DivideResponse message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.DivideResponse
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.DivideResponse} DivideResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        DivideResponse.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.DivideResponse();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.result = reader.double();
                        break;
                    }
                case 2: {
                        message.expression = reader.string();
                        break;
                    }
                case 3: {
                        message.dividedByZero = reader.bool();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a DivideResponse message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.DivideResponse
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.DivideResponse} DivideResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        DivideResponse.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a DivideResponse message.
         * @function verify
         * @memberof calculation.DivideResponse
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        DivideResponse.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.result != null && message.hasOwnProperty("result"))
                if (typeof message.result !== "number")
                    return "result: number expected";
            if (message.expression != null && message.hasOwnProperty("expression"))
                if (!$util.isString(message.expression))
                    return "expression: string expected";
            if (message.dividedByZero != null && message.hasOwnProperty("dividedByZero"))
                if (typeof message.dividedByZero !== "boolean")
                    return "dividedByZero: boolean expected";
            return null;
        };

        /**
         * Creates a DivideResponse message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.DivideResponse
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.DivideResponse} DivideResponse
         */
        DivideResponse.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.DivideResponse)
                return object;
            let message = new $root.calculation.DivideResponse();
            if (object.result != null)
                message.result = Number(object.result);
            if (object.expression != null)
                message.expression = String(object.expression);
            if (object.dividedByZero != null)
                message.dividedByZero = Boolean(object.dividedByZero);
            return message;
        };

        /**
         * Creates a plain object from a DivideResponse message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.DivideResponse
         * @static
         * @param {calculation.DivideResponse} message DivideResponse
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        DivideResponse.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.result = 0;
                object.expression = "";
                object.dividedByZero = false;
            }
            if (message.result != null && message.hasOwnProperty("result"))
                object.result = options.json && !isFinite(message.result) ? String(message.result) : message.result;
            if (message.expression != null && message.hasOwnProperty("expression"))
                object.expression = message.expression;
            if (message.dividedByZero != null && message.hasOwnProperty("dividedByZero"))
                object.dividedByZero = message.dividedByZero;
            return object;
        };

        /**
         * Converts this DivideResponse to JSON.
         * @function toJSON
         * @memberof calculation.DivideResponse
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        DivideResponse.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for DivideResponse
         * @function getTypeUrl
         * @memberof calculation.DivideResponse
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        DivideResponse.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.DivideResponse";
        };

        return DivideResponse;
    })();

    calculation.FibonacciRequest = (function() {

        /**
         * Properties of a FibonacciRequest.
         * @memberof calculation
         * @interface IFibonacciRequest
         * @property {number|null} [count] FibonacciRequest count
         */

        /**
         * Constructs a new FibonacciRequest.
         * @memberof calculation
         * @classdesc Represents a FibonacciRequest.
         * @implements IFibonacciRequest
         * @constructor
         * @param {calculation.IFibonacciRequest=} [properties] Properties to set
         */
        function FibonacciRequest(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * FibonacciRequest count.
         * @member {number} count
         * @memberof calculation.FibonacciRequest
         * @instance
         */
        FibonacciRequest.prototype.count = 0;

        /**
         * Creates a new FibonacciRequest instance using the specified properties.
         * @function create
         * @memberof calculation.FibonacciRequest
         * @static
         * @param {calculation.IFibonacciRequest=} [properties] Properties to set
         * @returns {calculation.FibonacciRequest} FibonacciRequest instance
         */
        FibonacciRequest.create = function create(properties) {
            return new FibonacciRequest(properties);
        };

        /**
         * Encodes the specified FibonacciRequest message. Does not implicitly {@link calculation.FibonacciRequest.verify|verify} messages.
         * @function encode
         * @memberof calculation.FibonacciRequest
         * @static
         * @param {calculation.IFibonacciRequest} message FibonacciRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        FibonacciRequest.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.count != null && Object.hasOwnProperty.call(message, "count"))
                writer.uint32(/* id 1, wireType 0 =*/8).int32(message.count);
            return writer;
        };

        /**
         * Encodes the specified FibonacciRequest message, length delimited. Does not implicitly {@link calculation.FibonacciRequest.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.FibonacciRequest
         * @static
         * @param {calculation.IFibonacciRequest} message FibonacciRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        FibonacciRequest.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a FibonacciRequest message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.FibonacciRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.FibonacciRequest} FibonacciRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        FibonacciRequest.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.FibonacciRequest();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.count = reader.int32();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a FibonacciRequest message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.FibonacciRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.FibonacciRequest} FibonacciRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        FibonacciRequest.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a FibonacciRequest message.
         * @function verify
         * @memberof calculation.FibonacciRequest
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        FibonacciRequest.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.count != null && message.hasOwnProperty("count"))
                if (!$util.isInteger(message.count))
                    return "count: integer expected";
            return null;
        };

        /**
         * Creates a FibonacciRequest message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.FibonacciRequest
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.FibonacciRequest} FibonacciRequest
         */
        FibonacciRequest.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.FibonacciRequest)
                return object;
            let message = new $root.calculation.FibonacciRequest();
            if (object.count != null)
                message.count = object.count | 0;
            return message;
        };

        /**
         * Creates a plain object from a FibonacciRequest message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.FibonacciRequest
         * @static
         * @param {calculation.FibonacciRequest} message FibonacciRequest
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        FibonacciRequest.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults)
                object.count = 0;
            if (message.count != null && message.hasOwnProperty("count"))
                object.count = message.count;
            return object;
        };

        /**
         * Converts this FibonacciRequest to JSON.
         * @function toJSON
         * @memberof calculation.FibonacciRequest
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        FibonacciRequest.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for FibonacciRequest
         * @function getTypeUrl
         * @memberof calculation.FibonacciRequest
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        FibonacciRequest.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.FibonacciRequest";
        };

        return FibonacciRequest;
    })();

    calculation.NumberResponse = (function() {

        /**
         * Properties of a NumberResponse.
         * @memberof calculation
         * @interface INumberResponse
         * @property {number|Long|null} [index] NumberResponse index
         * @property {number|null} [value] NumberResponse value
         */

        /**
         * Constructs a new NumberResponse.
         * @memberof calculation
         * @classdesc Represents a NumberResponse.
         * @implements INumberResponse
         * @constructor
         * @param {calculation.INumberResponse=} [properties] Properties to set
         */
        function NumberResponse(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * NumberResponse index.
         * @member {number|Long} index
         * @memberof calculation.NumberResponse
         * @instance
         */
        NumberResponse.prototype.index = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

        /**
         * NumberResponse value.
         * @member {number} value
         * @memberof calculation.NumberResponse
         * @instance
         */
        NumberResponse.prototype.value = 0;

        /**
         * Creates a new NumberResponse instance using the specified properties.
         * @function create
         * @memberof calculation.NumberResponse
         * @static
         * @param {calculation.INumberResponse=} [properties] Properties to set
         * @returns {calculation.NumberResponse} NumberResponse instance
         */
        NumberResponse.create = function create(properties) {
            return new NumberResponse(properties);
        };

        /**
         * Encodes the specified NumberResponse message. Does not implicitly {@link calculation.NumberResponse.verify|verify} messages.
         * @function encode
         * @memberof calculation.NumberResponse
         * @static
         * @param {calculation.INumberResponse} message NumberResponse message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        NumberResponse.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.index != null && Object.hasOwnProperty.call(message, "index"))
                writer.uint32(/* id 1, wireType 0 =*/8).int64(message.index);
            if (message.value != null && Object.hasOwnProperty.call(message, "value"))
                writer.uint32(/* id 2, wireType 1 =*/17).double(message.value);
            return writer;
        };

        /**
         * Encodes the specified NumberResponse message, length delimited. Does not implicitly {@link calculation.NumberResponse.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.NumberResponse
         * @static
         * @param {calculation.INumberResponse} message NumberResponse message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        NumberResponse.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a NumberResponse message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.NumberResponse
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.NumberResponse} NumberResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        NumberResponse.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.NumberResponse();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.index = reader.int64();
                        break;
                    }
                case 2: {
                        message.value = reader.double();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a NumberResponse message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.NumberResponse
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.NumberResponse} NumberResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        NumberResponse.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a NumberResponse message.
         * @function verify
         * @memberof calculation.NumberResponse
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        NumberResponse.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.index != null && message.hasOwnProperty("index"))
                if (!$util.isInteger(message.index) && !(message.index && $util.isInteger(message.index.low) && $util.isInteger(message.index.high)))
                    return "index: integer|Long expected";
            if (message.value != null && message.hasOwnProperty("value"))
                if (typeof message.value !== "number")
                    return "value: number expected";
            return null;
        };

        /**
         * Creates a NumberResponse message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.NumberResponse
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.NumberResponse} NumberResponse
         */
        NumberResponse.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.NumberResponse)
                return object;
            let message = new $root.calculation.NumberResponse();
            if (object.index != null)
                if ($util.Long)
                    (message.index = $util.Long.fromValue(object.index)).unsigned = false;
                else if (typeof object.index === "string")
                    message.index = parseInt(object.index, 10);
                else if (typeof object.index === "number")
                    message.index = object.index;
                else if (typeof object.index === "object")
                    message.index = new $util.LongBits(object.index.low >>> 0, object.index.high >>> 0).toNumber();
            if (object.value != null)
                message.value = Number(object.value);
            return message;
        };

        /**
         * Creates a plain object from a NumberResponse message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.NumberResponse
         * @static
         * @param {calculation.NumberResponse} message NumberResponse
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        NumberResponse.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                if ($util.Long) {
                    let long = new $util.Long(0, 0, false);
                    object.index = options.longs === String ? long.toString() : options.longs === Number ? long.toNumber() : long;
                } else
                    object.index = options.longs === String ? "0" : 0;
                object.value = 0;
            }
            if (message.index != null && message.hasOwnProperty("index"))
                if (typeof message.index === "number")
                    object.index = options.longs === String ? String(message.index) : message.index;
                else
                    object.index = options.longs === String ? $util.Long.prototype.toString.call(message.index) : options.longs === Number ? new $util.LongBits(message.index.low >>> 0, message.index.high >>> 0).toNumber() : message.index;
            if (message.value != null && message.hasOwnProperty("value"))
                object.value = options.json && !isFinite(message.value) ? String(message.value) : message.value;
            return object;
        };

        /**
         * Converts this NumberResponse to JSON.
         * @function toJSON
         * @memberof calculation.NumberResponse
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        NumberResponse.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for NumberResponse
         * @function getTypeUrl
         * @memberof calculation.NumberResponse
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        NumberResponse.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.NumberResponse";
        };

        return NumberResponse;
    })();

    calculation.ListHistoryRequest = (function() {

        /**
         * Properties of a ListHistoryRequest.
         * @memberof calculation
         * @interface IListHistoryRequest
         * @property {number|null} [limit] ListHistoryRequest limit
         * @property {string|null} [operation] ListHistoryRequest operation
         */

        /**
         * Constructs a new ListHistoryRequest.
         * @memberof calculation
         * @classdesc Represents a ListHistoryRequest.
         * @implements IListHistoryRequest
         * @constructor
         * @param {calculation.IListHistoryRequest=} [properties] Properties to set
         */
        function ListHistoryRequest(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * ListHistoryRequest limit.
         * @member {number} limit
         * @memberof calculation.ListHistoryRequest
         * @instance
         */
        ListHistoryRequest.prototype.limit = 0;

        /**
         * ListHistoryRequest operation.
         * @member {string} operation
         * @memberof calculation.ListHistoryRequest
         * @instance
         */
        ListHistoryRequest.prototype.operation = "";

        /**
         * Creates a new ListHistoryRequest instance using the specified properties.
         * @function create
         * @memberof calculation.ListHistoryRequest
         * @static
         * @param {calculation.IListHistoryRequest=} [properties] Properties to set
         * @returns {calculation.ListHistoryRequest} ListHistoryRequest instance
         */
        ListHistoryRequest.create = function create(properties) {
            return new ListHistoryRequest(properties);
        };

        /**
         * Encodes the specified ListHistoryRequest message. Does not implicitly {@link calculation.ListHistoryRequest.verify|verify} messages.
         * @function encode
         * @memberof calculation.ListHistoryRequest
         * @static
         * @param {calculation.IListHistoryRequest} message ListHistoryRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        ListHistoryRequest.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.limit != null && Object.hasOwnProperty.call(message, "limit"))
                writer.uint32(/* id 1, wireType 0 =*/8).int32(message.limit);
            if (message.operation != null && Object.hasOwnProperty.call(message, "operation"))
                writer.uint32(/* id 2, wireType 2 =*/18).string(message.operation);
            return writer;
        };

        /**
         * Encodes the specified ListHistoryRequest message, length delimited. Does not implicitly {@link calculation.ListHistoryRequest.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.ListHistoryRequest
         * @static
         * @param {calculation.IListHistoryRequest} message ListHistoryRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        ListHistoryRequest.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a ListHistoryRequest message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.ListHistoryRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.ListHistoryRequest} ListHistoryRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        ListHistoryRequest.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.ListHistoryRequest();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.limit = reader.int32();
                        break;
                    }
                case 2: {
                        message.operation = reader.string();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a ListHistoryRequest message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.ListHistoryRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.ListHistoryRequest} ListHistoryRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        ListHistoryRequest.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a ListHistoryRequest message.
         * @function verify
         * @memberof calculation.ListHistoryRequest
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        ListHistoryRequest.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.limit != null && message.hasOwnProperty("limit"))
                if (!$util.isInteger(message.limit))
                    return "limit: integer expected";
            if (message.operation != null && message.hasOwnProperty("operation"))
                if (!$util.isString(message.operation))
                    return "operation: string expected";
            return null;
        };

        /**
         * Creates a ListHistoryRequest message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.ListHistoryRequest
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.ListHistoryRequest} ListHistoryRequest
         */
        ListHistoryRequest.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.ListHistoryRequest)
                return object;
            let message = new $root.calculation.ListHistoryRequest();
            if (object.limit != null)
                message.limit = object.limit | 0;
            if (object.operation != null)
                message.operation = String(object.operation);
            return message;
        };

        /**
         * Creates a plain object from a ListHistoryRequest message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.ListHistoryRequest
         * @static
         * @param {calculation.ListHistoryRequest} message ListHistoryRequest
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        ListHistoryRequest.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.limit = 0;
                object.operation = "";
            }
            if (message.limit != null && message.hasOwnProperty("limit"))
                object.limit = message.limit;
            if (message.operation != null && message.hasOwnProperty("operation"))
                object.operation = message.operation;
            return object;
        };

        /**
         * Converts this ListHistoryRequest to JSON.
         * @function toJSON
         * @memberof calculation.ListHistoryRequest
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        ListHistoryRequest.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for ListHistoryRequest
         * @function getTypeUrl
         * @memberof calculation.ListHistoryRequest
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        ListHistoryRequest.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.ListHistoryRequest";
        };

        return ListHistoryRequest;
    })();

    calculation.CalculationRecord = (function() {

        /**
         * Properties of a CalculationRecord.
         * @memberof calculation
         * @interface ICalculationRecord
         * @property {string|null} [operation] CalculationRecord operation
         * @property {number|null} [num1] CalculationRecord num1
         * @property {number|null} [num2] CalculationRecord num2
         * @property {number|null} [result] CalculationRecord result
         * @property {number|Long|null} [timestamp] CalculationRecord timestamp
         */

        /**
         * Constructs a new CalculationRecord.
         * @memberof calculation
         * @classdesc Represents a CalculationRecord.
         * @implements ICalculationRecord
         * @constructor
         * @param {calculation.ICalculationRecord=} [properties] Properties to set
         */
        function CalculationRecord(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * CalculationRecord operation.
         * @member {string} operation
         * @memberof calculation.CalculationRecord
         * @instance
         */
        CalculationRecord.prototype.operation = "";

        /**
         * CalculationRecord num1.
         * @member {number} num1
         * @memberof calculation.CalculationRecord
         * @instance
         */
        CalculationRecord.prototype.num1 = 0;

        /**
         * CalculationRecord num2.
         * @member {number} num2
         * @memberof calculation.CalculationRecord
         * @instance
         */
        CalculationRecord.prototype.num2 = 0;

        /**
         * CalculationRecord result.
         * @member {number} result
         * @memberof calculation.CalculationRecord
         * @instance
         */
        CalculationRecord.prototype.result = 0;

        /**
         * CalculationRecord timestamp.
         * @member {number|Long} timestamp
         * @memberof calculation.CalculationRecord
         * @instance
         */
        CalculationRecord.prototype.timestamp = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

        /**
         * Creates a new CalculationRecord instance using the specified properties.
         * @function create
         * @memberof calculation.CalculationRecord
         * @static
         * @param {calculation.ICalculationRecord=} [properties] Properties to set
         * @returns {calculation.CalculationRecord} CalculationRecord instance
         */
        CalculationRecord.create = function create(properties) {
            return new CalculationRecord(properties);
        };

        /**
         * Encodes the specified CalculationRecord message. Does not implicitly {@link calculation.CalculationRecord.verify|verify} messages.
         * @function encode
         * @memberof calculation.CalculationRecord
         * @static
         * @param {calculation.ICalculationRecord} message CalculationRecord message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        CalculationRecord.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.operation != null && Object.hasOwnProperty.call(message, "operation"))
                writer.uint32(/* id 1, wireType 2 =*/10).string(message.operation);
            if (message.num1 != null && Object.hasOwnProperty.call(message, "num1"))
                writer.uint32(/* id 2, wireType 1 =*/17).double(message.num1);
            if (message.num2 != null && Object.hasOwnProperty.call(message, "num2"))
                writer.uint32(/* id 3, wireType 1 =*/25).double(message.num2);
            if (message.result != null && Object.hasOwnProperty.call(message, "result"))
                writer.uint32(/* id 4, wireType 1 =*/33).double(message.result);
            if (message.timestamp != null && Object.hasOwnProperty.call(message, "timestamp"))
                writer.uint32(/* id 5, wireType 0 =*/40).int64(message.timestamp);
            return writer;
        };

        /**
         * Encodes the specified CalculationRecord message, length delimited. Does not implicitly {@link calculation.CalculationRecord.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.CalculationRecord
         * @static
         * @param {calculation.ICalculationRecord} message CalculationRecord message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        CalculationRecord.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a CalculationRecord message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.CalculationRecord
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.CalculationRecord} CalculationRecord
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        CalculationRecord.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.CalculationRecord();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.operation = reader.string();
                        break;
                    }
                case 2: {
                        message.num1 = reader.double();
                        break;
                    }
                case 3: {
                        message.num2 = reader.double();
                        break;
                    }
                case 4: {
                        message.result = reader.double();
                        break;
                    }
                case 5: {
                        message.timestamp = reader.int64();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a CalculationRecord message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.CalculationRecord
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.CalculationRecord} CalculationRecord
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        CalculationRecord.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a CalculationRecord message.
         * @function verify
         * @memberof calculation.CalculationRecord
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        CalculationRecord.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.operation != null && message.hasOwnProperty("operation"))
                if (!$util.isString(message.operation))
                    return "operation: string expected";
            if (message.num1 != null && message.hasOwnProperty("num1"))
                if (typeof message.num1 !== "number")
                    return "num1: number expected";
            if (message.num2 != null && message.hasOwnProperty("num2"))
                if (typeof message.num2 !== "number")
                    return "num2: number expected";
            if (message.result != null && message.hasOwnProperty("result"))
                if (typeof message.result !== "number")
                    return "result: number expected";
            if (message.timestamp != null && message.hasOwnProperty("timestamp"))
                if (!$util.isInteger(message.timestamp) && !(message.timestamp && $util.isInteger(message.timestamp.low) && $util.isInteger(message.timestamp.high)))
                    return "timestamp: integer|Long expected";
            return null;
        };

        /**
         * Creates a CalculationRecord message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.CalculationRecord
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.CalculationRecord} CalculationRecord
         */
        CalculationRecord.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.CalculationRecord)
                return object;
            let message = new $root.calculation.CalculationRecord();
            if (object.operation != null)
                message.operation = String(object.operation);
            if (object.num1 != null)
                message.num1 = Number(object.num1);
            if (object.num2 != null)
                message.num2 = Number(object.num2);
            if (object.result != null)
                message.result = Number(object.result);
            if (object.timestamp != null)
                if ($util.Long)
                    (message.timestamp = $util.Long.fromValue(object.timestamp)).unsigned = false;
                else if (typeof object.timestamp === "string")
                    message.timestamp = parseInt(object.timestamp, 10);
                else if (typeof object.timestamp === "number")
                    message.timestamp = object.timestamp;
                else if (typeof object.timestamp === "object")
                    message.timestamp = new $util.LongBits(object.timestamp.low >>> 0, object.timestamp.high >>> 0).toNumber();
            return message;
        };

        /**
         * Creates a plain object from a CalculationRecord message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.CalculationRecord
         * @static
         * @param {calculation.CalculationRecord} message CalculationRecord
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        CalculationRecord.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.operation = "";
                object.num1 = 0;
                object.num2 = 0;
                object.result = 0;
                if ($util.Long) {
                    let long = new $util.Long(0, 0, false);
                    object.timestamp = options.longs === String ? long.toString() : options.longs === Number ? long.toNumber() : long;
                } else
                    object.timestamp = options.longs === String ? "0" : 0;
            }
            if (message.operation != null && message.hasOwnProperty("operation"))
                object.operation = message.operation;
            if (message.num1 != null && message.hasOwnProperty("num1"))
                object.num1 = options.json && !isFinite(message.num1) ? String(message.num1) : message.num1;
            if (message.num2 != null && message.hasOwnProperty("num2"))
                object.num2 = options.json && !isFinite(message.num2) ? String(message.num2) : message.num2;
            if (message.result != null && message.hasOwnProperty("result"))
                object.result = options.json && !isFinite(message.result) ? String(message.result) : message.result;
            if (message.timestamp != null && message.hasOwnProperty("timestamp"))
                if (typeof message.timestamp === "number")
                    object.timestamp = options.longs === String ? String(message.timestamp) : message.timestamp;
                else
                    object.timestamp = options.longs === String ? $util.Long.prototype.toString.call(message.timestamp) : options.longs === Number ? new $util.LongBits(message.timestamp.low >>> 0, message.timestamp.high >>> 0).toNumber() : message.timestamp;
            return object;
        };

        /**
         * Converts this CalculationRecord to JSON.
         * @function toJSON
         * @memberof calculation.CalculationRecord
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        CalculationRecord.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for CalculationRecord
         * @function getTypeUrl
         * @memberof calculation.CalculationRecord
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        CalculationRecord.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.CalculationRecord";
        };

        return CalculationRecord;
    })();

    calculation.NumberRequest = (function() {

        /**
         * Properties of a NumberRequest.
         * @memberof calculation
         * @interface INumberRequest
         * @property {number|null} [value] NumberRequest value
         */

        /**
         * Constructs a new NumberRequest.
         * @memberof calculation
         * @classdesc Represents a NumberRequest.
         * @implements INumberRequest
         * @constructor
         * @param {calculation.INumberRequest=} [properties] Properties to set
         */
        function NumberRequest(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * NumberRequest value.
         * @member {number} value
         * @memberof calculation.NumberRequest
         * @instance
         */
        NumberRequest.prototype.value = 0;

        /**
         * Creates a new NumberRequest instance using the specified properties.
         * @function create
         * @memberof calculation.NumberRequest
         * @static
         * @param {calculation.INumberRequest=} [properties] Properties to set
         * @returns {calculation.NumberRequest} NumberRequest instance
         */
        NumberRequest.create = function create(properties) {
            return new NumberRequest(properties);
        };

        /**
         * Encodes the specified NumberRequest message. Does not implicitly {@link calculation.NumberRequest.verify|verify} messages.
         * @function encode
         * @memberof calculation.NumberRequest
         * @static
         * @param {calculation.INumberRequest} message NumberRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        NumberRequest.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.value != null && Object.hasOwnProperty.call(message, "value"))
                writer.uint32(/* id 1, wireType 1 =*/9).double(message.value);
            return writer;
        };

        /**
         * Encodes the specified NumberRequest message, length delimited. Does not implicitly {@link calculation.NumberRequest.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.NumberRequest
         * @static
         * @param {calculation.INumberRequest} message NumberRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        NumberRequest.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a NumberRequest message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.NumberRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.NumberRequest} NumberRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        NumberRequest.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.NumberRequest();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.value = reader.double();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a NumberRequest message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.NumberRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.NumberRequest} NumberRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        NumberRequest.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a NumberRequest message.
         * @function verify
         * @memberof calculation.NumberRequest
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        NumberRequest.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.value != null && message.hasOwnProperty("value"))
                if (typeof message.value !== "number")
                    return "value: number expected";
            return null;
        };

        /**
         * Creates a NumberRequest message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.NumberRequest
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.NumberRequest} NumberRequest
         */
        NumberRequest.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.NumberRequest)
                return object;
            let message = new $root.calculation.NumberRequest();
            if (object.value != null)
                message.value = Number(object.value);
            return message;
        };

        /**
         * Creates a plain object from a NumberRequest message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.NumberRequest
         * @static
         * @param {calculation.NumberRequest} message NumberRequest
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        NumberRequest.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults)
                object.value = 0;
            if (message.value != null && message.hasOwnProperty("value"))
                object.value = options.json && !isFinite(message.value) ? String(message.value) : message.value;
            return object;
        };

        /**
         * Converts this NumberRequest to JSON.
         * @function toJSON
         * @memberof calculation.NumberRequest
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        NumberRequest.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for NumberRequest
         * @function getTypeUrl
         * @memberof calculation.NumberRequest
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        NumberRequest.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.NumberRequest";
        };

        return NumberRequest;
    })();

    calculation.SumResponse = (function() {

        /**
         * Properties of a SumResponse.
         * @memberof calculation
         * @interface ISumResponse
         * @property {number|null} [total] SumResponse total
         * @property {number|null} [count] SumResponse count
         * @property {number|null} [average] SumResponse average
         */

        /**
         * Constructs a new SumResponse.
         * @memberof calculation
         * @classdesc Represents a SumResponse.
         * @implements ISumResponse
         * @constructor
         * @param {calculation.ISumResponse=} [properties] Properties to set
         */
        function SumResponse(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * SumResponse total.
         * @member {number} total
         * @memberof calculation.SumResponse
         * @instance
         */
        SumResponse.prototype.total = 0;

        /**
         * SumResponse count.
         * @member {number} count
         * @memberof calculation.SumResponse
         * @instance
         */
        SumResponse.prototype.count = 0;

        /**
         * SumResponse average.
         * @member {number} average
         * @memberof calculation.SumResponse
         * @instance
         */
        SumResponse.prototype.average = 0;

        /**
         * Creates a new SumResponse instance using the specified properties.
         * @function create
         * @memberof calculation.SumResponse
         * @static
         * @param {calculation.ISumResponse=} [properties] Properties to set
         * @returns {calculation.SumResponse} SumResponse instance
         */
        SumResponse.create = function create(properties) {
            return new SumResponse(properties);
        };

        /**
         * Encodes the specified SumResponse message. Does not implicitly {@link calculation.SumResponse.verify|verify} messages.
         * @function encode
         * @memberof calculation.SumResponse
         * @static
         * @param {calculation.ISumResponse} message SumResponse message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        SumResponse.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.total != null && Object.hasOwnProperty.call(message, "total"))
                writer.uint32(/* id 1, wireType 1 =*/9).double(message.total);
            if (message.count != null && Object.hasOwnProperty.call(message, "count"))
                writer.uint32(/* id 2, wireType 0 =*/16).int32(message.count);
            if (message.average != null && Object.hasOwnProperty.call(message, "average"))
                writer.uint32(/* id 3, wireType 1 =*/25).double(message.average);
            return writer;
        };

        /**
         * Encodes the specified SumResponse message, length delimited. Does not implicitly {@link calculation.SumResponse.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.SumResponse
         * @static
         * @param {calculation.ISumResponse} message SumResponse message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        SumResponse.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a SumResponse message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.SumResponse
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.SumResponse} SumResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        SumResponse.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.SumResponse();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.total = reader.double();
                        break;
                    }
                case 2: {
                        message.count = reader.int32();
                        break;
                    }
                case 3: {
                        message.average = reader.double();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a SumResponse message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.SumResponse
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.SumResponse} SumResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        SumResponse.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a SumResponse message.
         * @function verify
         * @memberof calculation.SumResponse
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        SumResponse.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.total != null && message.hasOwnProperty("total"))
                if (typeof message.total !== "number")
                    return "total: number expected";
            if (message.count != null && message.hasOwnProperty("count"))
                if (!$util.isInteger(message.count))
                    return "count: integer expected";
            if (message.average != null && message.hasOwnProperty("average"))
                if (typeof message.average !== "number")
                    return "average: number expected";
            return null;
        };

        /**
         * Creates a SumResponse message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.SumResponse
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.SumResponse} SumResponse
         */
        SumResponse.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.SumResponse)
                return object;
            let message = new $root.calculation.SumResponse();
            if (object.total != null)
                message.total = Number(object.total);
            if (object.count != null)
                message.count = object.count | 0;
            if (object.average != null)
                message.average = Number(object.average);
            return message;
        };

        /**
         * Creates a plain object from a SumResponse message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.SumResponse
         * @static
         * @param {calculation.SumResponse} message SumResponse
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        SumResponse.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.total = 0;
                object.count = 0;
                object.average = 0;
            }
            if (message.total != null && message.hasOwnProperty("total"))
                object.total = options.json && !isFinite(message.total) ? String(message.total) : message.total;
            if (message.count != null && message.hasOwnProperty("count"))
                object.count = message.count;
            if (message.average != null && message.hasOwnProperty("average"))
                object.average = options.json && !isFinite(message.average) ? String(message.average) : message.average;
            return object;
        };

        /**
         * Converts this SumResponse to JSON.
         * @function toJSON
         * @memberof calculation.SumResponse
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        SumResponse.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for SumResponse
         * @function getTypeUrl
         * @memberof calculation.SumResponse
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        SumResponse.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.SumResponse";
        };

        return SumResponse;
    })();

    calculation.BatchItem = (function() {

        /**
         * Properties of a BatchItem.
         * @memberof calculation
         * @interface IBatchItem
         * @property {string|null} [operation] BatchItem operation
         * @property {number|null} [num1] BatchItem num1
         * @property {number|null} [num2] BatchItem num2
         */

        /**
         * Constructs a new BatchItem.
         * @memberof calculation
         * @classdesc Represents a BatchItem.
         * @implements IBatchItem
         * @constructor
         * @param {calculation.IBatchItem=} [properties] Properties to set
         */
        function BatchItem(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * BatchItem operation.
         * @member {string} operation
         * @memberof calculation.BatchItem
         * @instance
         */
        BatchItem.prototype.operation = "";

        /**
         * BatchItem num1.
         * @member {number} num1
         * @memberof calculation.BatchItem
         * @instance
         */
        BatchItem.prototype.num1 = 0;

        /**
         * BatchItem num2.
         * @member {number} num2
         * @memberof calculation.BatchItem
         * @instance
         */
        BatchItem.prototype.num2 = 0;

        /**
         * Creates a new BatchItem instance using the specified properties.
         * @function create
         * @memberof calculation.BatchItem
         * @static
         * @param {calculation.IBatchItem=} [properties] Properties to set
         * @returns {calculation.BatchItem} BatchItem instance
         */
        BatchItem.create = function create(properties) {
            return new BatchItem(properties);
        };

        /**
         * Encodes the specified BatchItem message. Does not implicitly {@link calculation.BatchItem.verify|verify} messages.
         * @function encode
         * @memberof calculation.BatchItem
         * @static
         * @param {calculation.IBatchItem} message BatchItem message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        BatchItem.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.operation != null && Object.hasOwnProperty.call(message, "operation"))
                writer.uint32(/* id 1, wireType 2 =*/10).string(message.operation);
            if (message.num1 != null && Object.hasOwnProperty.call(message, "num1"))
                writer.uint32(/* id 2, wireType 1 =*/17).double(message.num1);
            if (message.num2 != null && Object.hasOwnProperty.call(message, "num2"))
                writer.uint32(/* id 3, wireType 1 =*/25).double(message.num2);
            return writer;
        };

        /**
         * Encodes the specified BatchItem message, length delimited. Does not implicitly {@link calculation.BatchItem.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.BatchItem
         * @static
         * @param {calculation.IBatchItem} message BatchItem message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        BatchItem.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a BatchItem message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.BatchItem
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.BatchItem} BatchItem
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        BatchItem.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.BatchItem();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.operation = reader.string();
                        break;
                    }
                case 2: {
                        message.num1 = reader.double();
                        break;
                    }
                case 3: {
                        message.num2 = reader.double();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a BatchItem message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.BatchItem
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.BatchItem} BatchItem
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        BatchItem.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a BatchItem message.
         * @function verify
         * @memberof calculation.BatchItem
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        BatchItem.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.operation != null && message.hasOwnProperty("operation"))
                if (!$util.isString(message.operation))
                    return "operation: string expected";
            if (message.num1 != null && message.hasOwnProperty("num1"))
                if (typeof message.num1 !== "number")
                    return "num1: number expected";
            if (message.num2 != null && message.hasOwnProperty("num2"))
                if (typeof message.num2 !== "number")
                    return "num2: number expected";
            return null;
        };

        /**
         * Creates a BatchItem message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.BatchItem
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.BatchItem} BatchItem
         */
        BatchItem.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.BatchItem)
                return object;
            let message = new $root.calculation.BatchItem();
            if (object.operation != null)
                message.operation = String(object.operation);
            if (object.num1 != null)
                message.num1 = Number(object.num1);
            if (object.num2 != null)
                message.num2 = Number(object.num2);
            return message;
        };

        /**
         * Creates a plain object from a BatchItem message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.BatchItem
         * @static
         * @param {calculation.BatchItem} message BatchItem
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        BatchItem.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.operation = "";
                object.num1 = 0;
                object.num2 = 0;
            }
            if (message.operation != null && message.hasOwnProperty("operation"))
                object.operation = message.operation;
            if (message.num1 != null && message.hasOwnProperty("num1"))
                object.num1 = options.json && !isFinite(message.num1) ? String(message.num1) : message.num1;
            if (message.num2 != null && message.hasOwnProperty("num2"))
                object.num2 = options.json && !isFinite(message.num2) ? String(message.num2) : message.num2;
            return object;
        };

        /**
         * Converts this BatchItem to JSON.
         * @function toJSON
         * @memberof calculation.BatchItem
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        BatchItem.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for BatchItem
         * @function getTypeUrl
         * @memberof calculation.BatchItem
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        BatchItem.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.BatchItem";
        };

        return BatchItem;
    })();

    calculation.BatchResult = (function() {

        /**
         * Properties of a BatchResult.
         * @memberof calculation
         * @interface IBatchResult
         * @property {Array.<calculation.IBatchResultItem>|null} [items] BatchResult items
         * @property {number|null} [successCount] BatchResult successCount
         * @property {number|null} [errorCount] BatchResult errorCount
         */

        /**
         * Constructs a new BatchResult.
         * @memberof calculation
         * @classdesc Represents a BatchResult.
         * @implements IBatchResult
         * @constructor
         * @param {calculation.IBatchResult=} [properties] Properties to set
         */
        function BatchResult(properties) {
            this.items = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * BatchResult items.
         * @member {Array.<calculation.IBatchResultItem>} items
         * @memberof calculation.BatchResult
         * @instance
         */
        BatchResult.prototype.items = $util.emptyArray;

        /**
         * BatchResult successCount.
         * @member {number} successCount
         * @memberof calculation.BatchResult
         * @instance
         */
        BatchResult.prototype.successCount = 0;

        /**
         * BatchResult errorCount.
         * @member {number} errorCount
         * @memberof calculation.BatchResult
         * @instance
         */
        BatchResult.prototype.errorCount = 0;

        /**
         * Creates a new BatchResult instance using the specified properties.
         * @function create
         * @memberof calculation.BatchResult
         * @static
         * @param {calculation.IBatchResult=} [properties] Properties to set
         * @returns {calculation.BatchResult} BatchResult instance
         */
        BatchResult.create = function create(properties) {
            return new BatchResult(properties);
        };

        /**
         * Encodes the specified BatchResult message. Does not implicitly {@link calculation.BatchResult.verify|verify} messages.
         * @function encode
         * @memberof calculation.BatchResult
         * @static
         * @param {calculation.IBatchResult} message BatchResult message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        BatchResult.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.items != null && message.items.length)
                for (let i = 0; i < message.items.length; ++i)
                    $root.calculation.BatchResultItem.encode(message.items[i], writer.uint32(/* id 1, wireType 2 =*/10).fork()).ldelim();
            if (message.successCount != null && Object.hasOwnProperty.call(message, "successCount"))
                writer.uint32(/* id 2, wireType 0 =*/16).int32(message.successCount);
            if (message.errorCount != null && Object.hasOwnProperty.call(message, "errorCount"))
                writer.uint32(/* id 3, wireType 0 =*/24).int32(message.errorCount);
            return writer;
        };

        /**
         * Encodes the specified BatchResult message, length delimited. Does not implicitly {@link calculation.BatchResult.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.BatchResult
         * @static
         * @param {calculation.IBatchResult} message BatchResult message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        BatchResult.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a BatchResult message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.BatchResult
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.BatchResult} BatchResult
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        BatchResult.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.BatchResult();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        if (!(message.items && message.items.length))
                            message.items = [];
                        message.items.push($root.calculation.BatchResultItem.decode(reader, reader.uint32()));
                        break;
                    }
                case 2: {
                        message.successCount = reader.int32();
                        break;
                    }
                case 3: {
                        message.errorCount = reader.int32();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a BatchResult message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.BatchResult
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.BatchResult} BatchResult
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        BatchResult.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a BatchResult message.
         * @function verify
         * @memberof calculation.BatchResult
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        BatchResult.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.items != null && message.hasOwnProperty("items")) {
                if (!Array.isArray(message.items))
                    return "items: array expected";
                for (let i = 0; i < message.items.length; ++i) {
                    let error = $root.calculation.BatchResultItem.verify(message.items[i]);
                    if (error)
                        return "items." + error;
                }
            }
            if (message.successCount != null && message.hasOwnProperty("successCount"))
                if (!$util.isInteger(message.successCount))
                    return "successCount: integer expected";
            if (message.errorCount != null && message.hasOwnProperty("errorCount"))
                if (!$util.isInteger(message.errorCount))
                    return "errorCount: integer expected";
            return null;
        };

        /**
         * Creates a BatchResult message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.BatchResult
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.BatchResult} BatchResult
         */
        BatchResult.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.BatchResult)
                return object;
            let message = new $root.calculation.BatchResult();
            if (object.items) {
                if (!Array.isArray(object.items))
                    throw TypeError(".calculation.BatchResult.items: array expected");
                message.items = [];
                for (let i = 0; i < object.items.length; ++i) {
                    if (typeof object.items[i] !== "object")
                        throw TypeError(".calculation.BatchResult.items: object expected");
                    message.items[i] = $root.calculation.BatchResultItem.fromObject(object.items[i]);
                }
            }
            if (object.successCount != null)
                message.successCount = object.successCount | 0;
            if (object.errorCount != null)
                message.errorCount = object.errorCount | 0;
            return message;
        };

        /**
         * Creates a plain object from a BatchResult message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.BatchResult
         * @static
         * @param {calculation.BatchResult} message BatchResult
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        BatchResult.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.arrays || options.defaults)
                object.items = [];
            if (options.defaults) {
                object.successCount = 0;
                object.errorCount = 0;
            }
            if (message.items && message.items.length) {
                object.items = [];
                for (let j = 0; j < message.items.length; ++j)
                    object.items[j] = $root.calculation.BatchResultItem.toObject(message.items[j], options);
            }
            if (message.successCount != null && message.hasOwnProperty("successCount"))
                object.successCount = message.successCount;
            if (message.errorCount != null && message.hasOwnProperty("errorCount"))
                object.errorCount = message.errorCount;
            return object;
        };

        /**
         * Converts this BatchResult to JSON.
         * @function toJSON
         * @memberof calculation.BatchResult
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        BatchResult.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for BatchResult
         * @function getTypeUrl
         * @memberof calculation.BatchResult
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        BatchResult.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.BatchResult";
        };

        return BatchResult;
    })();

    calculation.BatchResultItem = (function() {

        /**
         * Properties of a BatchResultItem.
         * @memberof calculation
         * @interface IBatchResultItem
         * @property {string|null} [operation] BatchResultItem operation
         * @property {number|null} [num1] BatchResultItem num1
         * @property {number|null} [num2] BatchResultItem num2
         * @property {number|null} [result] BatchResultItem result
         * @property {boolean|null} [success] BatchResultItem success
         * @property {string|null} [errorMessage] BatchResultItem errorMessage
         */

        /**
         * Constructs a new BatchResultItem.
         * @memberof calculation
         * @classdesc Represents a BatchResultItem.
         * @implements IBatchResultItem
         * @constructor
         * @param {calculation.IBatchResultItem=} [properties] Properties to set
         */
        function BatchResultItem(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * BatchResultItem operation.
         * @member {string} operation
         * @memberof calculation.BatchResultItem
         * @instance
         */
        BatchResultItem.prototype.operation = "";

        /**
         * BatchResultItem num1.
         * @member {number} num1
         * @memberof calculation.BatchResultItem
         * @instance
         */
        BatchResultItem.prototype.num1 = 0;

        /**
         * BatchResultItem num2.
         * @member {number} num2
         * @memberof calculation.BatchResultItem
         * @instance
         */
        BatchResultItem.prototype.num2 = 0;

        /**
         * BatchResultItem result.
         * @member {number} result
         * @memberof calculation.BatchResultItem
         * @instance
         */
        BatchResultItem.prototype.result = 0;

        /**
         * BatchResultItem success.
         * @member {boolean} success
         * @memberof calculation.BatchResultItem
         * @instance
         */
        BatchResultItem.prototype.success = false;

        /**
         * BatchResultItem errorMessage.
         * @member {string} errorMessage
         * @memberof calculation.BatchResultItem
         * @instance
         */
        BatchResultItem.prototype.errorMessage = "";

        /**
         * Creates a new BatchResultItem instance using the specified properties.
         * @function create
         * @memberof calculation.BatchResultItem
         * @static
         * @param {calculation.IBatchResultItem=} [properties] Properties to set
         * @returns {calculation.BatchResultItem} BatchResultItem instance
         */
        BatchResultItem.create = function create(properties) {
            return new BatchResultItem(properties);
        };

        /**
         * Encodes the specified BatchResultItem message. Does not implicitly {@link calculation.BatchResultItem.verify|verify} messages.
         * @function encode
         * @memberof calculation.BatchResultItem
         * @static
         * @param {calculation.IBatchResultItem} message BatchResultItem message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        BatchResultItem.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.operation != null && Object.hasOwnProperty.call(message, "operation"))
                writer.uint32(/* id 1, wireType 2 =*/10).string(message.operation);
            if (message.num1 != null && Object.hasOwnProperty.call(message, "num1"))
                writer.uint32(/* id 2, wireType 1 =*/17).double(message.num1);
            if (message.num2 != null && Object.hasOwnProperty.call(message, "num2"))
                writer.uint32(/* id 3, wireType 1 =*/25).double(message.num2);
            if (message.result != null && Object.hasOwnProperty.call(message, "result"))
                writer.uint32(/* id 4, wireType 1 =*/33).double(message.result);
            if (message.success != null && Object.hasOwnProperty.call(message, "success"))
                writer.uint32(/* id 5, wireType 0 =*/40).bool(message.success);
            if (message.errorMessage != null && Object.hasOwnProperty.call(message, "errorMessage"))
                writer.uint32(/* id 6, wireType 2 =*/50).string(message.errorMessage);
            return writer;
        };

        /**
         * Encodes the specified BatchResultItem message, length delimited. Does not implicitly {@link calculation.BatchResultItem.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.BatchResultItem
         * @static
         * @param {calculation.IBatchResultItem} message BatchResultItem message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        BatchResultItem.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a BatchResultItem message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.BatchResultItem
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.BatchResultItem} BatchResultItem
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        BatchResultItem.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.BatchResultItem();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.operation = reader.string();
                        break;
                    }
                case 2: {
                        message.num1 = reader.double();
                        break;
                    }
                case 3: {
                        message.num2 = reader.double();
                        break;
                    }
                case 4: {
                        message.result = reader.double();
                        break;
                    }
                case 5: {
                        message.success = reader.bool();
                        break;
                    }
                case 6: {
                        message.errorMessage = reader.string();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a BatchResultItem message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.BatchResultItem
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.BatchResultItem} BatchResultItem
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        BatchResultItem.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a BatchResultItem message.
         * @function verify
         * @memberof calculation.BatchResultItem
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        BatchResultItem.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.operation != null && message.hasOwnProperty("operation"))
                if (!$util.isString(message.operation))
                    return "operation: string expected";
            if (message.num1 != null && message.hasOwnProperty("num1"))
                if (typeof message.num1 !== "number")
                    return "num1: number expected";
            if (message.num2 != null && message.hasOwnProperty("num2"))
                if (typeof message.num2 !== "number")
                    return "num2: number expected";
            if (message.result != null && message.hasOwnProperty("result"))
                if (typeof message.result !== "number")
                    return "result: number expected";
            if (message.success != null && message.hasOwnProperty("success"))
                if (typeof message.success !== "boolean")
                    return "success: boolean expected";
            if (message.errorMessage != null && message.hasOwnProperty("errorMessage"))
                if (!$util.isString(message.errorMessage))
                    return "errorMessage: string expected";
            return null;
        };

        /**
         * Creates a BatchResultItem message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.BatchResultItem
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.BatchResultItem} BatchResultItem
         */
        BatchResultItem.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.BatchResultItem)
                return object;
            let message = new $root.calculation.BatchResultItem();
            if (object.operation != null)
                message.operation = String(object.operation);
            if (object.num1 != null)
                message.num1 = Number(object.num1);
            if (object.num2 != null)
                message.num2 = Number(object.num2);
            if (object.result != null)
                message.result = Number(object.result);
            if (object.success != null)
                message.success = Boolean(object.success);
            if (object.errorMessage != null)
                message.errorMessage = String(object.errorMessage);
            return message;
        };

        /**
         * Creates a plain object from a BatchResultItem message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.BatchResultItem
         * @static
         * @param {calculation.BatchResultItem} message BatchResultItem
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        BatchResultItem.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.operation = "";
                object.num1 = 0;
                object.num2 = 0;
                object.result = 0;
                object.success = false;
                object.errorMessage = "";
            }
            if (message.operation != null && message.hasOwnProperty("operation"))
                object.operation = message.operation;
            if (message.num1 != null && message.hasOwnProperty("num1"))
                object.num1 = options.json && !isFinite(message.num1) ? String(message.num1) : message.num1;
            if (message.num2 != null && message.hasOwnProperty("num2"))
                object.num2 = options.json && !isFinite(message.num2) ? String(message.num2) : message.num2;
            if (message.result != null && message.hasOwnProperty("result"))
                object.result = options.json && !isFinite(message.result) ? String(message.result) : message.result;
            if (message.success != null && message.hasOwnProperty("success"))
                object.success = message.success;
            if (message.errorMessage != null && message.hasOwnProperty("errorMessage"))
                object.errorMessage = message.errorMessage;
            return object;
        };

        /**
         * Converts this BatchResultItem to JSON.
         * @function toJSON
         * @memberof calculation.BatchResultItem
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        BatchResultItem.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for BatchResultItem
         * @function getTypeUrl
         * @memberof calculation.BatchResultItem
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        BatchResultItem.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.BatchResultItem";
        };

        return BatchResultItem;
    })();

    calculation.CalculateRequest = (function() {

        /**
         * Properties of a CalculateRequest.
         * @memberof calculation
         * @interface ICalculateRequest
         * @property {string|null} [expression] CalculateRequest expression
         * @property {string|null} [requestId] CalculateRequest requestId
         */

        /**
         * Constructs a new CalculateRequest.
         * @memberof calculation
         * @classdesc Represents a CalculateRequest.
         * @implements ICalculateRequest
         * @constructor
         * @param {calculation.ICalculateRequest=} [properties] Properties to set
         */
        function CalculateRequest(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * CalculateRequest expression.
         * @member {string} expression
         * @memberof calculation.CalculateRequest
         * @instance
         */
        CalculateRequest.prototype.expression = "";

        /**
         * CalculateRequest requestId.
         * @member {string} requestId
         * @memberof calculation.CalculateRequest
         * @instance
         */
        CalculateRequest.prototype.requestId = "";

        /**
         * Creates a new CalculateRequest instance using the specified properties.
         * @function create
         * @memberof calculation.CalculateRequest
         * @static
         * @param {calculation.ICalculateRequest=} [properties] Properties to set
         * @returns {calculation.CalculateRequest} CalculateRequest instance
         */
        CalculateRequest.create = function create(properties) {
            return new CalculateRequest(properties);
        };

        /**
         * Encodes the specified CalculateRequest message. Does not implicitly {@link calculation.CalculateRequest.verify|verify} messages.
         * @function encode
         * @memberof calculation.CalculateRequest
         * @static
         * @param {calculation.ICalculateRequest} message CalculateRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        CalculateRequest.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.expression != null && Object.hasOwnProperty.call(message, "expression"))
                writer.uint32(/* id 1, wireType 2 =*/10).string(message.expression);
            if (message.requestId != null && Object.hasOwnProperty.call(message, "requestId"))
                writer.uint32(/* id 2, wireType 2 =*/18).string(message.requestId);
            return writer;
        };

        /**
         * Encodes the specified CalculateRequest message, length delimited. Does not implicitly {@link calculation.CalculateRequest.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.CalculateRequest
         * @static
         * @param {calculation.ICalculateRequest} message CalculateRequest message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        CalculateRequest.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a CalculateRequest message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.CalculateRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.CalculateRequest} CalculateRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        CalculateRequest.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.CalculateRequest();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.expression = reader.string();
                        break;
                    }
                case 2: {
                        message.requestId = reader.string();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a CalculateRequest message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.CalculateRequest
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.CalculateRequest} CalculateRequest
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        CalculateRequest.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a CalculateRequest message.
         * @function verify
         * @memberof calculation.CalculateRequest
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        CalculateRequest.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.expression != null && message.hasOwnProperty("expression"))
                if (!$util.isString(message.expression))
                    return "expression: string expected";
            if (message.requestId != null && message.hasOwnProperty("requestId"))
                if (!$util.isString(message.requestId))
                    return "requestId: string expected";
            return null;
        };

        /**
         * Creates a CalculateRequest message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.CalculateRequest
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.CalculateRequest} CalculateRequest
         */
        CalculateRequest.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.CalculateRequest)
                return object;
            let message = new $root.calculation.CalculateRequest();
            if (object.expression != null)
                message.expression = String(object.expression);
            if (object.requestId != null)
                message.requestId = String(object.requestId);
            return message;
        };

        /**
         * Creates a plain object from a CalculateRequest message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.CalculateRequest
         * @static
         * @param {calculation.CalculateRequest} message CalculateRequest
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        CalculateRequest.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.expression = "";
                object.requestId = "";
            }
            if (message.expression != null && message.hasOwnProperty("expression"))
                object.expression = message.expression;
            if (message.requestId != null && message.hasOwnProperty("requestId"))
                object.requestId = message.requestId;
            return object;
        };

        /**
         * Converts this CalculateRequest to JSON.
         * @function toJSON
         * @memberof calculation.CalculateRequest
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        CalculateRequest.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for CalculateRequest
         * @function getTypeUrl
         * @memberof calculation.CalculateRequest
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        CalculateRequest.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.CalculateRequest";
        };

        return CalculateRequest;
    })();

    calculation.CalculateResponse = (function() {

        /**
         * Properties of a CalculateResponse.
         * @memberof calculation
         * @interface ICalculateResponse
         * @property {string|null} [requestId] CalculateResponse requestId
         * @property {number|null} [result] CalculateResponse result
         * @property {string|null} [parsedExpression] CalculateResponse parsedExpression
         * @property {boolean|null} [success] CalculateResponse success
         * @property {string|null} [errorMessage] CalculateResponse errorMessage
         */

        /**
         * Constructs a new CalculateResponse.
         * @memberof calculation
         * @classdesc Represents a CalculateResponse.
         * @implements ICalculateResponse
         * @constructor
         * @param {calculation.ICalculateResponse=} [properties] Properties to set
         */
        function CalculateResponse(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * CalculateResponse requestId.
         * @member {string} requestId
         * @memberof calculation.CalculateResponse
         * @instance
         */
        CalculateResponse.prototype.requestId = "";

        /**
         * CalculateResponse result.
         * @member {number} result
         * @memberof calculation.CalculateResponse
         * @instance
         */
        CalculateResponse.prototype.result = 0;

        /**
         * CalculateResponse parsedExpression.
         * @member {string} parsedExpression
         * @memberof calculation.CalculateResponse
         * @instance
         */
        CalculateResponse.prototype.parsedExpression = "";

        /**
         * CalculateResponse success.
         * @member {boolean} success
         * @memberof calculation.CalculateResponse
         * @instance
         */
        CalculateResponse.prototype.success = false;

        /**
         * CalculateResponse errorMessage.
         * @member {string} errorMessage
         * @memberof calculation.CalculateResponse
         * @instance
         */
        CalculateResponse.prototype.errorMessage = "";

        /**
         * Creates a new CalculateResponse instance using the specified properties.
         * @function create
         * @memberof calculation.CalculateResponse
         * @static
         * @param {calculation.ICalculateResponse=} [properties] Properties to set
         * @returns {calculation.CalculateResponse} CalculateResponse instance
         */
        CalculateResponse.create = function create(properties) {
            return new CalculateResponse(properties);
        };

        /**
         * Encodes the specified CalculateResponse message. Does not implicitly {@link calculation.CalculateResponse.verify|verify} messages.
         * @function encode
         * @memberof calculation.CalculateResponse
         * @static
         * @param {calculation.ICalculateResponse} message CalculateResponse message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        CalculateResponse.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.requestId != null && Object.hasOwnProperty.call(message, "requestId"))
                writer.uint32(/* id 1, wireType 2 =*/10).string(message.requestId);
            if (message.result != null && Object.hasOwnProperty.call(message, "result"))
                writer.uint32(/* id 2, wireType 1 =*/17).double(message.result);
            if (message.parsedExpression != null && Object.hasOwnProperty.call(message, "parsedExpression"))
                writer.uint32(/* id 3, wireType 2 =*/26).string(message.parsedExpression);
            if (message.success != null && Object.hasOwnProperty.call(message, "success"))
                writer.uint32(/* id 4, wireType 0 =*/32).bool(message.success);
            if (message.errorMessage != null && Object.hasOwnProperty.call(message, "errorMessage"))
                writer.uint32(/* id 5, wireType 2 =*/42).string(message.errorMessage);
            return writer;
        };

        /**
         * Encodes the specified CalculateResponse message, length delimited. Does not implicitly {@link calculation.CalculateResponse.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.CalculateResponse
         * @static
         * @param {calculation.ICalculateResponse} message CalculateResponse message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        CalculateResponse.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a CalculateResponse message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.CalculateResponse
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.CalculateResponse} CalculateResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        CalculateResponse.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.CalculateResponse();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.requestId = reader.string();
                        break;
                    }
                case 2: {
                        message.result = reader.double();
                        break;
                    }
                case 3: {
                        message.parsedExpression = reader.string();
                        break;
                    }
                case 4: {
                        message.success = reader.bool();
                        break;
                    }
                case 5: {
                        message.errorMessage = reader.string();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a CalculateResponse message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.CalculateResponse
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.CalculateResponse} CalculateResponse
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        CalculateResponse.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a CalculateResponse message.
         * @function verify
         * @memberof calculation.CalculateResponse
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        CalculateResponse.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.requestId != null && message.hasOwnProperty("requestId"))
                if (!$util.isString(message.requestId))
                    return "requestId: string expected";
            if (message.result != null && message.hasOwnProperty("result"))
                if (typeof message.result !== "number")
                    return "result: number expected";
            if (message.parsedExpression != null && message.hasOwnProperty("parsedExpression"))
                if (!$util.isString(message.parsedExpression))
                    return "parsedExpression: string expected";
            if (message.success != null && message.hasOwnProperty("success"))
                if (typeof message.success !== "boolean")
                    return "success: boolean expected";
            if (message.errorMessage != null && message.hasOwnProperty("errorMessage"))
                if (!$util.isString(message.errorMessage))
                    return "errorMessage: string expected";
            return null;
        };

        /**
         * Creates a CalculateResponse message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.CalculateResponse
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.CalculateResponse} CalculateResponse
         */
        CalculateResponse.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.CalculateResponse)
                return object;
            let message = new $root.calculation.CalculateResponse();
            if (object.requestId != null)
                message.requestId = String(object.requestId);
            if (object.result != null)
                message.result = Number(object.result);
            if (object.parsedExpression != null)
                message.parsedExpression = String(object.parsedExpression);
            if (object.success != null)
                message.success = Boolean(object.success);
            if (object.errorMessage != null)
                message.errorMessage = String(object.errorMessage);
            return message;
        };

        /**
         * Creates a plain object from a CalculateResponse message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.CalculateResponse
         * @static
         * @param {calculation.CalculateResponse} message CalculateResponse
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        CalculateResponse.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.requestId = "";
                object.result = 0;
                object.parsedExpression = "";
                object.success = false;
                object.errorMessage = "";
            }
            if (message.requestId != null && message.hasOwnProperty("requestId"))
                object.requestId = message.requestId;
            if (message.result != null && message.hasOwnProperty("result"))
                object.result = options.json && !isFinite(message.result) ? String(message.result) : message.result;
            if (message.parsedExpression != null && message.hasOwnProperty("parsedExpression"))
                object.parsedExpression = message.parsedExpression;
            if (message.success != null && message.hasOwnProperty("success"))
                object.success = message.success;
            if (message.errorMessage != null && message.hasOwnProperty("errorMessage"))
                object.errorMessage = message.errorMessage;
            return object;
        };

        /**
         * Converts this CalculateResponse to JSON.
         * @function toJSON
         * @memberof calculation.CalculateResponse
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        CalculateResponse.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for CalculateResponse
         * @function getTypeUrl
         * @memberof calculation.CalculateResponse
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        CalculateResponse.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.CalculateResponse";
        };

        return CalculateResponse;
    })();

    calculation.TransformStep = (function() {

        /**
         * Properties of a TransformStep.
         * @memberof calculation
         * @interface ITransformStep
         * @property {number|null} [input] TransformStep input
         * @property {calculation.TransformType|null} [type] TransformStep type
         * @property {number|null} [param] TransformStep param
         */

        /**
         * Constructs a new TransformStep.
         * @memberof calculation
         * @classdesc Represents a TransformStep.
         * @implements ITransformStep
         * @constructor
         * @param {calculation.ITransformStep=} [properties] Properties to set
         */
        function TransformStep(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * TransformStep input.
         * @member {number} input
         * @memberof calculation.TransformStep
         * @instance
         */
        TransformStep.prototype.input = 0;

        /**
         * TransformStep type.
         * @member {calculation.TransformType} type
         * @memberof calculation.TransformStep
         * @instance
         */
        TransformStep.prototype.type = 0;

        /**
         * TransformStep param.
         * @member {number} param
         * @memberof calculation.TransformStep
         * @instance
         */
        TransformStep.prototype.param = 0;

        /**
         * Creates a new TransformStep instance using the specified properties.
         * @function create
         * @memberof calculation.TransformStep
         * @static
         * @param {calculation.ITransformStep=} [properties] Properties to set
         * @returns {calculation.TransformStep} TransformStep instance
         */
        TransformStep.create = function create(properties) {
            return new TransformStep(properties);
        };

        /**
         * Encodes the specified TransformStep message. Does not implicitly {@link calculation.TransformStep.verify|verify} messages.
         * @function encode
         * @memberof calculation.TransformStep
         * @static
         * @param {calculation.ITransformStep} message TransformStep message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        TransformStep.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.input != null && Object.hasOwnProperty.call(message, "input"))
                writer.uint32(/* id 1, wireType 1 =*/9).double(message.input);
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                writer.uint32(/* id 2, wireType 0 =*/16).int32(message.type);
            if (message.param != null && Object.hasOwnProperty.call(message, "param"))
                writer.uint32(/* id 3, wireType 1 =*/25).double(message.param);
            return writer;
        };

        /**
         * Encodes the specified TransformStep message, length delimited. Does not implicitly {@link calculation.TransformStep.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.TransformStep
         * @static
         * @param {calculation.ITransformStep} message TransformStep message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        TransformStep.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a TransformStep message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.TransformStep
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.TransformStep} TransformStep
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        TransformStep.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.TransformStep();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.input = reader.double();
                        break;
                    }
                case 2: {
                        message.type = reader.int32();
                        break;
                    }
                case 3: {
                        message.param = reader.double();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a TransformStep message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.TransformStep
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.TransformStep} TransformStep
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        TransformStep.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a TransformStep message.
         * @function verify
         * @memberof calculation.TransformStep
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        TransformStep.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.input != null && message.hasOwnProperty("input"))
                if (typeof message.input !== "number")
                    return "input: number expected";
            if (message.type != null && message.hasOwnProperty("type"))
                switch (message.type) {
                default:
                    return "type: enum value expected";
                case 0:
                case 1:
                case 2:
                case 3:
                case 4:
                case 5:
                    break;
                }
            if (message.param != null && message.hasOwnProperty("param"))
                if (typeof message.param !== "number")
                    return "param: number expected";
            return null;
        };

        /**
         * Creates a TransformStep message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.TransformStep
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.TransformStep} TransformStep
         */
        TransformStep.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.TransformStep)
                return object;
            let message = new $root.calculation.TransformStep();
            if (object.input != null)
                message.input = Number(object.input);
            switch (object.type) {
            default:
                if (typeof object.type === "number") {
                    message.type = object.type;
                    break;
                }
                break;
            case "TRANSFORM_UNSPECIFIED":
            case 0:
                message.type = 0;
                break;
            case "TRANSFORM_MULTIPLY":
            case 1:
                message.type = 1;
                break;
            case "TRANSFORM_ADD":
            case 2:
                message.type = 2;
                break;
            case "TRANSFORM_POWER":
            case 3:
                message.type = 3;
                break;
            case "TRANSFORM_SQRT":
            case 4:
                message.type = 4;
                break;
            case "TRANSFORM_ABS":
            case 5:
                message.type = 5;
                break;
            }
            if (object.param != null)
                message.param = Number(object.param);
            return message;
        };

        /**
         * Creates a plain object from a TransformStep message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.TransformStep
         * @static
         * @param {calculation.TransformStep} message TransformStep
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        TransformStep.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.input = 0;
                object.type = options.enums === String ? "TRANSFORM_UNSPECIFIED" : 0;
                object.param = 0;
            }
            if (message.input != null && message.hasOwnProperty("input"))
                object.input = options.json && !isFinite(message.input) ? String(message.input) : message.input;
            if (message.type != null && message.hasOwnProperty("type"))
                object.type = options.enums === String ? $root.calculation.TransformType[message.type] === undefined ? message.type : $root.calculation.TransformType[message.type] : message.type;
            if (message.param != null && message.hasOwnProperty("param"))
                object.param = options.json && !isFinite(message.param) ? String(message.param) : message.param;
            return object;
        };

        /**
         * Converts this TransformStep to JSON.
         * @function toJSON
         * @memberof calculation.TransformStep
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        TransformStep.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for TransformStep
         * @function getTypeUrl
         * @memberof calculation.TransformStep
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        TransformStep.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.TransformStep";
        };

        return TransformStep;
    })();

    /**
     * TransformType enum.
     * @name calculation.TransformType
     * @enum {number}
     * @property {number} TRANSFORM_UNSPECIFIED=0 TRANSFORM_UNSPECIFIED value
     * @property {number} TRANSFORM_MULTIPLY=1 TRANSFORM_MULTIPLY value
     * @property {number} TRANSFORM_ADD=2 TRANSFORM_ADD value
     * @property {number} TRANSFORM_POWER=3 TRANSFORM_POWER value
     * @property {number} TRANSFORM_SQRT=4 TRANSFORM_SQRT value
     * @property {number} TRANSFORM_ABS=5 TRANSFORM_ABS value
     */
    calculation.TransformType = (function() {
        const valuesById = {}, values = Object.create(valuesById);
        values[valuesById[0] = "TRANSFORM_UNSPECIFIED"] = 0;
        values[valuesById[1] = "TRANSFORM_MULTIPLY"] = 1;
        values[valuesById[2] = "TRANSFORM_ADD"] = 2;
        values[valuesById[3] = "TRANSFORM_POWER"] = 3;
        values[valuesById[4] = "TRANSFORM_SQRT"] = 4;
        values[valuesById[5] = "TRANSFORM_ABS"] = 5;
        return values;
    })();

    calculation.TransformResult = (function() {

        /**
         * Properties of a TransformResult.
         * @memberof calculation
         * @interface ITransformResult
         * @property {number|null} [input] TransformResult input
         * @property {number|null} [output] TransformResult output
         * @property {calculation.TransformType|null} [type] TransformResult type
         * @property {number|null} [stepIndex] TransformResult stepIndex
         */

        /**
         * Constructs a new TransformResult.
         * @memberof calculation
         * @classdesc Represents a TransformResult.
         * @implements ITransformResult
         * @constructor
         * @param {calculation.ITransformResult=} [properties] Properties to set
         */
        function TransformResult(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * TransformResult input.
         * @member {number} input
         * @memberof calculation.TransformResult
         * @instance
         */
        TransformResult.prototype.input = 0;

        /**
         * TransformResult output.
         * @member {number} output
         * @memberof calculation.TransformResult
         * @instance
         */
        TransformResult.prototype.output = 0;

        /**
         * TransformResult type.
         * @member {calculation.TransformType} type
         * @memberof calculation.TransformResult
         * @instance
         */
        TransformResult.prototype.type = 0;

        /**
         * TransformResult stepIndex.
         * @member {number} stepIndex
         * @memberof calculation.TransformResult
         * @instance
         */
        TransformResult.prototype.stepIndex = 0;

        /**
         * Creates a new TransformResult instance using the specified properties.
         * @function create
         * @memberof calculation.TransformResult
         * @static
         * @param {calculation.ITransformResult=} [properties] Properties to set
         * @returns {calculation.TransformResult} TransformResult instance
         */
        TransformResult.create = function create(properties) {
            return new TransformResult(properties);
        };

        /**
         * Encodes the specified TransformResult message. Does not implicitly {@link calculation.TransformResult.verify|verify} messages.
         * @function encode
         * @memberof calculation.TransformResult
         * @static
         * @param {calculation.ITransformResult} message TransformResult message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        TransformResult.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message.input != null && Object.hasOwnProperty.call(message, "input"))
                writer.uint32(/* id 1, wireType 1 =*/9).double(message.input);
            if (message.output != null && Object.hasOwnProperty.call(message, "output"))
                writer.uint32(/* id 2, wireType 1 =*/17).double(message.output);
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                writer.uint32(/* id 3, wireType 0 =*/24).int32(message.type);
            if (message.stepIndex != null && Object.hasOwnProperty.call(message, "stepIndex"))
                writer.uint32(/* id 4, wireType 0 =*/32).int32(message.stepIndex);
            return writer;
        };

        /**
         * Encodes the specified TransformResult message, length delimited. Does not implicitly {@link calculation.TransformResult.verify|verify} messages.
         * @function encodeDelimited
         * @memberof calculation.TransformResult
         * @static
         * @param {calculation.ITransformResult} message TransformResult message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        TransformResult.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a TransformResult message from the specified reader or buffer.
         * @function decode
         * @memberof calculation.TransformResult
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {calculation.TransformResult} TransformResult
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        TransformResult.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.calculation.TransformResult();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.input = reader.double();
                        break;
                    }
                case 2: {
                        message.output = reader.double();
                        break;
                    }
                case 3: {
                        message.type = reader.int32();
                        break;
                    }
                case 4: {
                        message.stepIndex = reader.int32();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a TransformResult message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof calculation.TransformResult
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {calculation.TransformResult} TransformResult
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        TransformResult.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a TransformResult message.
         * @function verify
         * @memberof calculation.TransformResult
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        TransformResult.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message.input != null && message.hasOwnProperty("input"))
                if (typeof message.input !== "number")
                    return "input: number expected";
            if (message.output != null && message.hasOwnProperty("output"))
                if (typeof message.output !== "number")
                    return "output: number expected";
            if (message.type != null && message.hasOwnProperty("type"))
                switch (message.type) {
                default:
                    return "type: enum value expected";
                case 0:
                case 1:
                case 2:
                case 3:
                case 4:
                case 5:
                    break;
                }
            if (message.stepIndex != null && message.hasOwnProperty("stepIndex"))
                if (!$util.isInteger(message.stepIndex))
                    return "stepIndex: integer expected";
            return null;
        };

        /**
         * Creates a TransformResult message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof calculation.TransformResult
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {calculation.TransformResult} TransformResult
         */
        TransformResult.fromObject = function fromObject(object) {
            if (object instanceof $root.calculation.TransformResult)
                return object;
            let message = new $root.calculation.TransformResult();
            if (object.input != null)
                message.input = Number(object.input);
            if (object.output != null)
                message.output = Number(object.output);
            switch (object.type) {
            default:
                if (typeof object.type === "number") {
                    message.type = object.type;
                    break;
                }
                break;
            case "TRANSFORM_UNSPECIFIED":
            case 0:
                message.type = 0;
                break;
            case "TRANSFORM_MULTIPLY":
            case 1:
                message.type = 1;
                break;
            case "TRANSFORM_ADD":
            case 2:
                message.type = 2;
                break;
            case "TRANSFORM_POWER":
            case 3:
                message.type = 3;
                break;
            case "TRANSFORM_SQRT":
            case 4:
                message.type = 4;
                break;
            case "TRANSFORM_ABS":
            case 5:
                message.type = 5;
                break;
            }
            if (object.stepIndex != null)
                message.stepIndex = object.stepIndex | 0;
            return message;
        };

        /**
         * Creates a plain object from a TransformResult message. Also converts values to other types if specified.
         * @function toObject
         * @memberof calculation.TransformResult
         * @static
         * @param {calculation.TransformResult} message TransformResult
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        TransformResult.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object.input = 0;
                object.output = 0;
                object.type = options.enums === String ? "TRANSFORM_UNSPECIFIED" : 0;
                object.stepIndex = 0;
            }
            if (message.input != null && message.hasOwnProperty("input"))
                object.input = options.json && !isFinite(message.input) ? String(message.input) : message.input;
            if (message.output != null && message.hasOwnProperty("output"))
                object.output = options.json && !isFinite(message.output) ? String(message.output) : message.output;
            if (message.type != null && message.hasOwnProperty("type"))
                object.type = options.enums === String ? $root.calculation.TransformType[message.type] === undefined ? message.type : $root.calculation.TransformType[message.type] : message.type;
            if (message.stepIndex != null && message.hasOwnProperty("stepIndex"))
                object.stepIndex = message.stepIndex;
            return object;
        };

        /**
         * Converts this TransformResult to JSON.
         * @function toJSON
         * @memberof calculation.TransformResult
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        TransformResult.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for TransformResult
         * @function getTypeUrl
         * @memberof calculation.TransformResult
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        TransformResult.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/calculation.TransformResult";
        };

        return TransformResult;
    })();

    return calculation;
})();

export { $root as default };
