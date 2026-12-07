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

/**
 * Channelz entity references (the subset of upstream's channelz module that
 * the client surface refers to). The channelz *service* (an admin service
 * served by a Server) is not part of this client library.
 */

export interface ChannelRef {
  kind: EntityTypes.channel;
  id: number;
  name: string;
}

export const enum EntityTypes {
  channel = 'channel',
  subchannel = 'subchannel',
  server = 'server',
  socket = 'socket',
}

interface ChannelEntry {
  ref: ChannelRef;
}

const channelMap = new Map<number, ChannelEntry>();
let nextChannelId = 1;

/** Registers a channel and returns its reference. */
export function registerChannelz(name: string): ChannelRef {
  const ref: ChannelRef = { id: nextChannelId++, name, kind: EntityTypes.channel };
  channelMap.set(ref.id, { ref });
  return ref;
}

/** Removes a previously registered reference. */
export function unregisterChannelzRef(ref: ChannelRef): void {
  channelMap.delete(ref.id);
}
