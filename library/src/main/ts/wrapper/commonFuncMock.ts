/*
 * Copyright (c) 2024 Shenzhen Kaihong Digital Industry Development Co., Ltd.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

export class process {
  static nextTick(callback: (arg1: any) => void, arg1: any): void ;

  static nextTick(callback: () => void): void ;

  static nextTick(callback: (arg1: any,arg2?: any,arg3?: any,arg4?: any,arg5?: any) => void,arg1?: any,arg2?: any,arg3?: any,arg4?: any,arg5?: any): void {
    Promise.resolve().then(() => callback(arg1,arg2,arg3,arg4,arg5));
  }

  static nextTick6(callback: (arg1: any,arg2: any,arg3: any,arg4: any,arg5: any) => void,arg1: any,arg2: any,arg3: any,arg4: any,arg5: any): void {
    Promise.resolve().then(() => callback(arg1,arg2,arg3,arg4,arg5));
  }

  static emitWarning(input:string){
    console.warn(input)
  }
}


