
# Documentation

Namespaces: [main](#main)

---

# main

## Aliases for 'main'

```js
// The number of hash slots a Redis cluster divides its keys over.
+ value SLOT_COUNT (16384)
```

### SLOT_COUNT

The number of hash slots a Redis cluster divides its keys over.

## Enums for 'main'

```js
// The kinds of `Value`.
+ enum TYPE { null, string, int, float, bool, array, map, set, push, error, big_number, verbatim }
```

### TYPE

The kinds of `Value`.

`string`, `int`, `array` and `null` are what RESP2 servers send. The others are RESP3
types (`redis.connect(..., protocol: 3)`): `float` for doubles, `bool` for `#t`/`#f`,
`map` for maps, `set` for sets, `push` for out-of-band messages, `big_number` for
integers that do not fit, and `verbatim` for text with a format hint in `code`.

## Functions for 'main'

```js
// Reads a `redis://`, `rediss://`, `unix://`, or `redis+unix://` URL as a `Config`, for a pool or a changed setting.
+ fn config_from_url(text: String, timeout_ms: uint (5000)) Config !Error
// Opens a connection and logs in.
+ fn connect(host: String ("127.0.0.1"), port: u32 (6379), password: String (""), db: uint (0), username: String (""), timeout_ms: uint (5000), protocol: uint (2)) Connection !Error
// Connects to a Redis Cluster: asks the first node that answers where the slots are.
+ fn connect_cluster(config: ClusterConfig) Cluster !Error
// Asks the sentinels where the primary is, and connects to it.
+ fn connect_sentinel(config: SentinelConfig) Connection !Error
// Opens a connection over a Unix domain socket and logs in.
+ fn connect_unix(path: String, password: String (""), db: uint (0), username: String (""), timeout_ms: uint (5000), protocol: uint (2)) Connection !Error
// Opens a connection described by a URL.
+ fn connect_url(text: String, timeout_ms: uint (5000)) Connection !Error
// Opens a connection described by a `Config` and logs in.
+ fn connect_with(config: Config) Connection !Error
// Returns the cluster hash slot of a key: CRC16 of the key modulo 16384.
+ fn key_slot(key: String) uint
// Zero-copy variant of `key_slot` operating directly on a byte slice.
+ fn key_slot_bytes(key: local &[u8]) uint
// Returns the replicas of the primary, as `host:port` (or `[ipv6]:port`), for reads that may be a moment behind.
+ fn sentinel_replicas(config: SentinelConfig) Array[String] !Error
```

### config_from_url

Reads a `redis://`, `rediss://`, `unix://`, or `redis+unix://` URL as a `Config`, for a pool
or a changed setting.

Supported query parameters on all schemes: `db`, `username`, `password`, `protocol` (2 or 3),
`client_name`, `read_timeout_ms`, and `write_timeout_ms`.

### connect

Opens a connection and logs in.

`password` and `username` are only sent when they are given: a server without a password
needs neither, a server with `requirepass` needs the password alone, and an ACL user needs
both. `protocol` 3 asks for RESP3 with `HELLO`, which needs Redis 6 or newer; the default 2
works with every version and every command of this package.

The connection waits forever for a reply once it is up, so that blocking commands such as
`blpop` work; `set_timeouts` changes that.

```valk
let con = redis.connect("127.0.0.1", 6379) ! panic("%{E.message}")
```

### connect_cluster

Connects to a Redis Cluster: asks the first node that answers where the slots are.

```valk
let cluster = redis.connect_cluster(redis.ClusterConfig {
    nodes: .{ "10.0.0.1:6379", "10.0.0.2:6379" }
    password: "secret"
}) ! panic("%{E.message}")
```

### connect_sentinel

Asks the sentinels where the primary is, and connects to it.

Every sentinel is tried in turn: one that cannot be reached, or that does not know the name,
is passed over. The connection is checked with `ROLE` before it is handed back, so a sentinel
that is behind on a failover cannot hand you a replica to write to.

```valk
let con = redis.connect_sentinel(redis.SentinelConfig {
    sentinels: .{ "10.0.0.1:26379", "10.0.0.2:26379" }
    master_name: "cache"
}) ! panic("%{E.message}")
```

A pool made with `Pool.from_sentinel` opens its connections this way, and follows a
failover.

### connect_unix

Opens a connection over a Unix domain socket and logs in.

```valk
let con = redis.connect_unix("/var/run/redis/redis.sock") ! panic("%{E.message}")
```

### connect_url

Opens a connection described by a URL.

`redis://` is a plain TCP connection, `rediss://` one over TLS, and `unix://` or
`redis+unix://` one over a Unix domain socket. The URL may carry the credentials and the
database: `rediss://default:secret@cache.example.com:6380/2` or
`unix://:secret@/var/run/redis/redis.sock?db=2`. A `protocol=3` in the query string asks
for RESP3.

### connect_with

Opens a connection described by a `Config` and logs in.

`connect`, `connect_url` and `Pool` all end up here.

### key_slot

Returns the cluster hash slot of a key: CRC16 of the key modulo 16384.

When the key holds a `{...}` with something in between, only that part is hashed, so
`{user:1}:name` and `{user:1}:mail` share a slot and can be used in one command.

### key_slot_bytes

Zero-copy variant of `key_slot` operating directly on a byte slice.

### sentinel_replicas

Returns the replicas of the primary, as `host:port` (or `[ipv6]:port`), for reads that may be
a moment behind.

The first sentinel that answers is the one that is believed.

## Classes for 'main'

```js
// The result of `xautoclaim`: the cursor for the next scan, the claimed entries, and any IDs that were deleted from the stream and removed from the PEL.
+ class AutoClaimResult {
    // Entry IDs that no longer existed in the stream and were dropped from the PEL (Redis 7.0+).
    + deleted_ids: Array[String]
    // Entries claimed for the consumer (with empty `fields` when `just_id` was true).
    + entries: Array[StreamEntry]
    // Cursor ID to pass as `start` in the next `xautoclaim` call (`"0-0"` when done).
    + next_id: String
}
```

### AutoClaimResult

The result of `xautoclaim`: the cursor for the next scan, the claimed entries, and any IDs
that were deleted from the stream and removed from the PEL.

#### deleted_ids

Entry IDs that no longer existed in the stream and were dropped from the PEL (Redis 7.0+).

#### entries

Entries claimed for the consumer (with empty `fields` when `just_id` was true).

#### next_id

Cursor ID to pass as `start` in the next `xautoclaim` call (`"0-0"` when done).

```js
// A `Connection` or a `Cluster`: something that runs commands.
+ interface Client {
    // Runs one command and returns its reply; an error reply throws `server`.
    + fn run(args: Array[String]) Value !Error
}
```

### Client

A `Connection` or a `Cluster`: something that runs commands.

#### run

Runs one command and returns its reply; an error reply throws `server`.

```js
// A client for a Redis Cluster.
+ class Cluster is Client {
    // The settings this client was made with.
    + config: ClusterConfig
    // How many times the slot map was read from the cluster.
    ~ refreshes: uint

    // Appends to a key and returns the new length.
    + fn append(key: String, value: String) uint !Error
    // Counts the number of set bits (population counting) in a string.
    + fn bitcount(key: String, start: int (0), end: int (-1), by_bit: bool (false)) uint !Error
    // Performs a bitwise operation (`"AND"`, `"OR"`, `"XOR"`, or `"NOT"`) between `keys` and stores the result in `destination`, returning the byte length of the stored string.
    + fn bitop(operation: String, destination: String, keys: Array[String]) uint !Error
    // Returns the position of the first bit set to `bit` in a string, or -1 if not found.
    + fn bitpos(key: String, bit: bool, start: int (0), end: ?int (null), by_bit: bool (false)) int !Error
    // Blocking variant of `lmove`. Waits up to `timeout_seconds` (0 waits forever) for an element to become available in `source`. Needs Redis 6.2 or newer.
    + fn blmove(source: String, destination: String, from_left: bool (true), to_left: bool (true), timeout_seconds: float (0)) ?String !Error
    // Waits for a value at the head of a list and takes it off.
    + fn blpop(key: String, timeout_seconds: uint (0)) ?String !Error
    // Waits for a value at the head of any of `keys`, in the order given.
    + fn blpop_many(keys: Array[String], timeout_seconds: uint (0)) ?Array[String] !Error
    // Waits for a value at the tail of a list and takes it off.
    + fn brpop(key: String, timeout_seconds: uint (0)) ?String !Error
    // Waits for a value at the tail of any of `keys`, in the order given.
    + fn brpop_many(keys: Array[String], timeout_seconds: uint (0)) ?Array[String] !Error
    // Blocking pop of the highest-scored member from the first non-empty sorted set in `keys`. Returns null when `timeout_seconds` elapses (0 waits forever).
    + fn bzpopmax(keys: Array[String], timeout_seconds: float (0)) ?PoppedMember !Error
    // Blocking pop of the lowest-scored member from the first non-empty sorted set in `keys`. Returns null when `timeout_seconds` elapses (0 waits forever).
    + fn bzpopmin(keys: Array[String], timeout_seconds: float (0)) ?PoppedMember !Error
    // Closes the pools to every node. Connections that are handed out close when they come back.
    + fn close() void
    // Takes a connection to the primary of `key` out of its pool, for what needs one connection for several commands: a transaction, a blocking command or a subscription. Give it back with `put`.
    + fn connection_for(key: String) Connection !Error
    // Copies the value stored at `source` to `destination` and returns whether it was copied.
    + fn copy_key(source: String, destination: String, db: ?uint (null), replace: bool (false)) bool !Error
    // Returns how many keys the cluster holds.
    + fn dbsize() uint !Error
    // Takes 1 off a number held at a key and returns the result.
    + fn decr(key: String) int !Error
    // Takes `amount` off a number held at a key and returns the result.
    + fn decr_by(key: String, amount: int) int !Error
    // Removes a key and returns whether it existed.
    + fn del(key: String) bool !Error
    // Multi-key `DEL` across arbitrary hash slots, batched per cluster node via pipeline.
    + fn del_batch(keys: Array[String]) uint !Error
    // Removes several keys and returns how many existed.
    + fn del_many(keys: Array[String]) uint !Error
    // Serializes the value stored at `key` in a Redis-specific format, or returns null if missing.
    + fn dump(key: String) ?String !Error
    // Runs a Lua script on the server and returns its reply.
    + fn eval(source: String, keys: Array[String] (.{}), args: Array[String] (.{})) Value !Error
    // Read-only variant of `eval` (`EVAL_RO`, Redis 7.0+). May be routed to replicas on a cluster.
    + fn eval_ro(source: String, keys: Array[String] (.{}), args: Array[String] (.{})) Value !Error
    // Runs a script the server already has, by its SHA-1. Throws `server` with the code `NOSCRIPT` when it does not have it.
    + fn evalsha(sha: String, keys: Array[String] (.{}), args: Array[String] (.{})) Value !Error
    // Read-only variant of `evalsha` (`EVALSHA_RO`, Redis 7.0+). May be routed to replicas.
    + fn evalsha_ro(sha: String, keys: Array[String] (.{}), args: Array[String] (.{})) Value !Error
    // Returns whether a key exists.
    + fn exists(key: String) bool !Error
    // Returns how many of `keys` exist. A key present several times counts each time.
    + fn exists_many(keys: Array[String]) uint !Error
    // Gives a key a lifetime in seconds and returns whether it was set.
    + fn expire(key: String, seconds: uint, nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) bool !Error
    // Makes a key expire at a Unix time in seconds.
    + fn expire_at(key: String, unix_seconds: uint, nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) bool !Error
    // Returns the absolute Unix timestamp in seconds at which the key will expire, -1 if it has no expiration, or -2 if it does not exist. Needs Redis 7.0 or newer.
    + fn expire_time(key: String) int !Error
    // Invokes a loaded Redis Function (`FCALL`, Redis 7.0+).
    + fn fcall(function_name: String, keys: Array[String] (.{}), args: Array[String] (.{})) Value !Error
    // Read-only variant of `fcall` (`FCALL_RO`, Redis 7.0+). May be routed to replicas.
    + fn fcall_ro(function_name: String, keys: Array[String] (.{}), args: Array[String] (.{})) Value !Error
    // Removes every key from every primary; a cluster has one database, so this is `flushdb`.
    + fn flushall(async_mode: bool (false)) void !Error
    // Removes every key from every primary. Set `async_mode: true` to free memory in the background.
    + fn flushdb(async_mode: bool (false)) void !Error
    // Deletes a Redis Functions library on every primary (Redis 7.0+).
    + fn function_delete(library_name: String) void !Error
    // Deletes all Redis Functions libraries on every primary (Redis 7.0+).
    + fn function_flush(async_mode: bool (false)) void !Error
    // Loads a Redis Functions library on every primary and returns its name (Redis 7.0+).
    + fn function_load(code: String, replace: bool (false)) String !Error
    // Adds a geospatial item (longitude, latitude, member) to `key` and returns whether it is new (or changed when `ch` is true).
    + fn geoadd(key: String, longitude: float, latitude: float, member: String, nx: bool (false), xx: bool (false), ch: bool (false)) bool !Error
    // Adds several geospatial items to `key` and returns how many were added (or changed with `ch`).
    + fn geoadd_many(key: String, members: Array[GeoMember], nx: bool (false), xx: bool (false), ch: bool (false)) uint !Error
    // Returns the distance between `member1` and `member2` in `unit` (`"m"`, `"km"`, `"ft"`, or `"mi"`), or null if either member is missing.
    + fn geodist(key: String, member1: String, member2: String, unit: String ("m")) ?float !Error
    // Returns standard 11-character Geohash strings for each member; missing members are null.
    + fn geohash(key: String, members: Array[String]) Array[?String] !Error
    // Returns the longitude and latitude of each member in `members`; missing members are null.
    + fn geopos(key: String, members: Array[String]) Array[?GeoPosition] !Error
    // Searches a geospatial index by radius or bounding box. Needs Redis 6.2 or newer.
    + fn geosearch(key: String, options: GeoSearchOptions) Array[GeoSearchResult] !Error
    // Searches `source` like `geosearch` and stores the results in `destination`, returning the number of stored elements. Needs Redis 6.2 or newer.
    + fn geosearchstore(destination: String, source: String, options: GeoSearchOptions, store_dist: bool (false)) uint !Error
    // Returns the value of a key, or null when it does not exist.
    + fn get(key: String) ?String !Error
    // Zero-copy `GET` taking a byte slice key, routed by `key_slot_bytes(key)`.
    + fn get_bytes(key: local &[u8]) ?ByteBuffer !Error
    // Buffer-reusing `GET` routed to the cluster slot of `key`.
    + fn get_into(key: local &[u8], out: ByteBuffer) bool !Error
    // Streams the value of `key` directly from the owning cluster node into `out` in O(64KB) memory. Follows `MOVED` / `ASK` redirects before writing any bytes to `out`.
    + fn get_stream(key: local &[u8], out: Writer) ?uint !Error
    // Returns the bit value at `offset` in the string value stored at `key`.
    + fn getbit(key: String, offset: uint) bool !Error
    // Returns a key and deletes it. Needs Redis 6.2 or newer.
    + fn getdel(key: String) ?String !Error
    // Returns the value of a key and optionally updates or removes its expiration.
    + fn getex(key: String, expire_seconds: uint (0), expire_ms: uint (0), expire_at_seconds: uint (0), expire_at_ms: uint (0), persist: bool (false)) ?String !Error
    // Returns the substring of the string stored at `key` between `start` and `end` (inclusive).
    + fn getrange(key: String, start: int, end: int) String !Error
    // Sets a key and returns what it held before.
    + fn getset(key: String, value: String) ?String !Error
    // Removes one field of a hash and returns whether it existed.
    + fn hdel(key: String, field: String) bool !Error
    // Removes several fields of a hash and returns how many existed.
    + fn hdel_many(key: String, fields: Array[String]) uint !Error
    // Returns whether a hash has a field.
    + fn hexists(key: String, field: String) bool !Error
    // Sets a lifetime in seconds on specific hash `fields`. Returns per-field status codes (`1` set, `0` condition not met, `2` expired immediately, `-2` missing). Needs Redis 7.4+.
    + fn hexpire(key: String, seconds: uint, fields: Array[String], nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) Array[int] !Error
    // Sets an absolute Unix expiration timestamp in seconds on specific hash `fields`. Needs Redis 7.4+.
    + fn hexpire_at(key: String, unix_seconds: uint, fields: Array[String], nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) Array[int] !Error
    // Returns one field of a hash, or null when the field or the key does not exist.
    + fn hget(key: String, field: String) ?String !Error
    // Returns every field of a hash with its value, or an empty map when the key does not exist.
    + fn hgetall(key: String) Map[String] !Error
    // Adds `amount` to a number held in a field and returns the result.
    + fn hincr_by(key: String, field: String, amount: int) int !Error
    // Adds a floating point `amount` to a number held in a field and returns the result.
    + fn hincr_by_float(key: String, field: String, amount: float) float !Error
    // Returns the field names of a hash.
    + fn hkeys(key: String) Array[String] !Error
    // Returns how many fields a hash has.
    + fn hlen(key: String) uint !Error
    // Returns the values of several fields; a field that does not exist becomes null.
    + fn hmget(key: String, fields: Array[String]) Array[?String] !Error
    // Removes the expiration from specific hash `fields` (`1` persisted, `-1` no expiry, `-2` missing). Needs Redis 7.4+.
    + fn hpersist(key: String, fields: Array[String]) Array[int] !Error
    // Sets a lifetime in milliseconds on specific hash `fields`. Needs Redis 7.4+.
    + fn hpexpire(key: String, milliseconds: uint, fields: Array[String], nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) Array[int] !Error
    // Sets an absolute Unix expiration timestamp in milliseconds on specific hash `fields`. Needs Redis 7.4+.
    + fn hpexpire_at(key: String, unix_ms: uint, fields: Array[String], nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) Array[int] !Error
    // Returns the remaining TTL in milliseconds for each field (`-1` no expiry, `-2` missing). Needs Redis 7.4+.
    + fn hpttl(key: String, fields: Array[String]) Array[int] !Error
    // Returns a random field name from a hash, or null when the key does not exist. Needs Redis 6.2+.
    + fn hrandfield(key: String) ?String !Error
    // Returns `count` random field names from a hash. A negative `count` may repeat fields. Needs Redis 6.2+.
    + fn hrandfields(key: String, count: int) Array[String] !Error
    // Returns `count` random fields with their values from a hash. Needs Redis 6.2+.
    + fn hrandfields_with_values(key: String, count: int) Array[HashField] !Error
    // Reads one page of a hash, as fields with their values.
    + fn hscan(key: String, cursor: uint (0), pattern: String (""), count: uint (0)) (uint, Map[String]) !Error
    // Walks every field and value of a hash, a page at a time.
    + fn hscan_iter(key: String, pattern: String (""), count: uint (0)) HashScanIterator
    // Sets one field of a hash and returns whether the field is new.
    + fn hset(key: String, field: String, value: String) bool !Error
    // Sets several fields of a hash and returns how many of them are new.
    + fn hset_many(key: String, values: Map[String]) uint !Error
    // Sets one field of a hash only when it does not exist yet.
    + fn hsetnx(key: String, field: String, value: String) bool !Error
    // Returns the string length of the value associated with `field` in a hash, or 0 if missing.
    + fn hstrlen(key: String, field: String) uint !Error
    // Returns the remaining TTL in seconds for each field (`-1` no expiry, `-2` missing). Needs Redis 7.4+.
    + fn httl(key: String, fields: Array[String]) Array[int] !Error
    // Returns the values of a hash.
    + fn hvals(key: String) Array[String] !Error
    // Adds 1 to a number held at a key and returns the result. A missing key counts as 0.
    + fn incr(key: String) int !Error
    // Adds `amount` to a number held at a key and returns the result.
    + fn incr_by(key: String, amount: int) int !Error
    // Adds a floating point `amount` to a number held at a key and returns the result.
    + fn incr_by_float(key: String, amount: float) float !Error
    // Returns every key matching a glob pattern, from every primary.
    + fn keys(pattern: String ("*")) Array[String] !Error
    // Returns the value at an offset of a list, or null when the offset lies outside it.
    + fn lindex(key: String, index: int) ?String !Error
    // Inserts `element` before or after `pivot` in the list, returning the new length (or -1 if `pivot` was not found, 0 if the key does not exist).
    + fn linsert(key: String, before: bool, pivot: String, element: String) int !Error
    // Returns how many values a list holds.
    + fn llen(key: String) uint !Error
    // Atomically pops an element from `source` (`LEFT` when `from_left`, `RIGHT` otherwise) and pushes it to `destination` (`LEFT` when `to_left`, `RIGHT` otherwise).
    + fn lmove(source: String, destination: String, from_left: bool (true), to_left: bool (true)) ?String !Error
    // Takes the first value off a list, or null when it is empty.
    + fn lpop(key: String) ?String !Error
    // Takes up to `count` values off the head of a list. Needs Redis 6.2 or newer.
    + fn lpop_many(key: String, count: uint) Array[String] !Error
    // Returns the index of the first matching `element` in a list, or null when not found. Needs Redis 6.0.6 or newer.
    + fn lpos(key: String, element: String, rank: int (0), maxlen: uint (0)) ?uint !Error
    // Returns up to `count` matching indices of `element` in a list (0 returns all matches). Needs Redis 6.0.6 or newer.
    + fn lpos_many(key: String, element: String, count: uint (0), rank: int (0), maxlen: uint (0)) Array[uint] !Error
    // Adds a value at the head of a list and returns its new length.
    + fn lpush(key: String, value: String) uint !Error
    // Adds several values at the head of a list, the last one ending up first.
    + fn lpush_many(key: String, values: Array[String]) uint !Error
    // Adds a value at the head of a list only if the key already exists and holds a list.
    + fn lpushx(key: String, value: String) uint !Error
    // Returns the values of a list between two offsets. Negative offsets count from the end, so `lrange(key, 0, -1)` is the whole list.
    + fn lrange(key: String, start: int (0), stop: int (-1)) Array[String] !Error
    // Removes values equal to `value` and returns how many were removed.
    + fn lrem(key: String, value: String, count: int (0)) uint !Error
    // Writes the value at an offset of a list. Throws `server` when the offset lies outside it.
    + fn lset(key: String, index: int, value: String) void !Error
    // Keeps only the values between two offsets and removes the rest.
    + fn ltrim(key: String, start: int, stop: int) void !Error
    // Returns the number of bytes that a key and its value require in RAM, or null if missing.
    + fn memory_usage(key: String, samples: uint (0)) ?uint !Error
    // Returns the values of several keys at once; a key that does not exist becomes null.
    + fn mget(keys: Array[String]) Array[?String] !Error
    // Multi-key `GET` across arbitrary hash slots, batched per cluster node via pipeline.
    + fn mget_batch(keys: Array[String]) Array[?String] !Error
    // Sets several keys at once.
    + fn mset(values: Map[String]) void !Error
    // Multi-key `SET` across arbitrary hash slots, batched per cluster node via pipeline.
    + fn mset_batch(values: Map[String]) void !Error
    // Sets several keys at once only if none of them exist, returning whether they were written.
    + fn msetnx(values: Map[String]) bool !Error
    // Removes the lifetime of a key, so that it stays until it is deleted.
    + fn persist(key: String) bool !Error
    // Gives a key a lifetime in milliseconds and returns whether it was set.
    + fn pexpire(key: String, milliseconds: uint, nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) bool !Error
    // Makes a key expire at a Unix time in milliseconds.
    + fn pexpire_at(key: String, unix_ms: uint, nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) bool !Error
    // Returns the absolute Unix timestamp in milliseconds at which the key will expire, -1 if it has no expiration, or -2 if it does not exist. Needs Redis 7.0 or newer.
    + fn pexpire_time(key: String) int !Error
    // Adds `elements` to the HyperLogLog stored at `key` and returns whether its internal cardinality estimate changed.
    + fn pfadd(key: String, elements: Array[String]) bool !Error
    // Returns the approximated cardinality of the union of the HyperLogLogs at `keys`.
    + fn pfcount(keys: Array[String]) uint !Error
    // Merges multiple HyperLogLog values into `destination`.
    + fn pfmerge(destination: String, sources: Array[String]) void !Error
    // Sends `PING` to every primary and returns whether all of them answered.
    + fn ping() bool
    // Starts a pipeline: commands are sent per node in one go.
    + fn pipeline() ClusterPipeline
    // Returns the addresses of the primaries, as `host:port`.
    + fn primaries() Array[String]
    // Returns the address of the primary that serves the slot of `key`, as `host:port`.
    + fn primary_for(key: String) String !Error
    // Returns the milliseconds a key still has to live, -1 when it has no lifetime and -2 when it does not exist.
    + fn pttl(key: String) int !Error
    // Publishes a message and returns how many subscribers the server handed it to.
    + fn publish(channel: String, message: String) uint !Error
    // Gives back a connection from `connection_for`.
    + fn put(con: Connection) void
    // Reads which node serves which slot from the cluster again.
    + fn refresh() void !Error
    // Renames a key. Throws `server` when the key does not exist.
    + fn rename(key: String, to: String) void !Error
    // Renames a key when the new name is free, and returns whether it was renamed.
    + fn rename_nx(key: String, to: String) bool !Error
    // Creates a key from a `dump`-serialized value with a TTL in milliseconds (0 for no expiry).
    + fn restore(key: String, ttl_ms: uint, serialized: String, replace: bool (false), abs_ttl: bool (false), idle_time: uint (0), freq: uint (0)) void !Error
    // Takes the last value off a list, or null when it is empty.
    + fn rpop(key: String) ?String !Error
    // Takes up to `count` values off the tail of a list. Needs Redis 6.2 or newer.
    + fn rpop_many(key: String, count: uint) Array[String] !Error
    // Takes the last value off one list and puts it at the head of another.
    + fn rpoplpush(key: String, to: String) ?String !Error
    // Adds a value at the tail of a list and returns its new length.
    + fn rpush(key: String, value: String) uint !Error
    // Adds several values at the tail of a list, in order.
    + fn rpush_many(key: String, values: Array[String]) uint !Error
    // Adds a value at the tail of a list only if the key already exists and holds a list.
    + fn rpushx(key: String, value: String) uint !Error
    // Runs one command on the node of its key and returns the reply.
    + fn run(args: Array[String]) Value !Error
    // Runs a command on every primary and returns their replies, in the order of `primaries`.
    + fn run_on_primaries(args: Array[String]) Array[Value] !Error
    // The same as `run`, but an error reply is returned as a `Value` of type `error` instead of thrown.
    + fn run_raw(args: Array[String]) Value !Error
    // Adds a member to a set and returns whether it is new.
    + fn sadd(key: String, member: String) bool !Error
    // Adds several members to a set and returns how many are new.
    + fn sadd_many(key: String, members: Array[String]) uint !Error
    // Walks every key of the cluster, one primary after the other.
    + fn scan_iter(pattern: String (""), count: uint (0)) ScanIterator
    // Returns how many members a set has.
    + fn scard(key: String) uint !Error
    // Stores a script on every primary and returns its SHA-1.
    + fn script_load(source: String) String !Error
    // Returns the members of the first key that the other keys do not hold.
    + fn sdiff(keys: Array[String]) Array[String] !Error
    // Stores the difference of `keys` in `to` and returns how many members there are.
    + fn sdiffstore(to: String, keys: Array[String]) uint !Error
    // Sets the value of a key and returns whether it was written.
    + fn set(key: String, value: String, expire_seconds: uint (0), expire_ms: uint (0), if_not_exists: bool (false), if_exists: bool (false), keep_ttl: bool (false)) bool !Error
    // Zero-copy `SET` taking byte slices directly, routed by `key_slot_bytes(key)`.
    + fn set_bytes(key: local &[u8], value: local &[u8], expire_seconds: uint (0), expire_ms: uint (0), if_not_exists: bool (false), if_exists: bool (false), keep_ttl: bool (false)) bool !Error
    // Sets `key` to `value` and returns its previous value (`SET ... GET`), or null if it did not exist. Needs Redis 6.2 or newer.
    + fn set_get(key: String, value: String, expire_seconds: uint (0), expire_ms: uint (0), if_not_exists: bool (false), if_exists: bool (false), keep_ttl: bool (false)) ?String !Error
    // Sets `key` to `value` with full `SET` options (`EX`, `PX`, `EXAT`, `PXAT`, `NX`, `XX`, `KEEPTTL`, `GET`).
    + fn set_options(key: String, value: String, options: SetOptions) Value !Error
    // Sets or clears the bit at `offset` in the string value stored at `key`, returning the original bit value.
    + fn setbit(key: String, offset: uint, value: bool) bool !Error
    // Sets a key with a lifetime in seconds.
    + fn setex(key: String, value: String, seconds: uint) void !Error
    // Sets a key only when it does not exist yet, and returns whether it was written.
    + fn setnx(key: String, value: String) bool !Error
    // Overwrites part of the string stored at `key` starting at `offset` and returns the new byte length of the string.
    + fn setrange(key: String, offset: uint, value: String) uint !Error
    // Returns the members that every one of `keys` holds.
    + fn sinter(keys: Array[String]) Array[String] !Error
    // Returns the cardinality of the intersection of `keys`, optionally stopping at `limit` (0 is unlimited). Needs Redis 7.0 or newer.
    + fn sintercard(keys: Array[String], limit: uint (0)) uint !Error
    // Stores the members that every one of `keys` holds in `to` and returns how many there are.
    + fn sinterstore(to: String, keys: Array[String]) uint !Error
    // Returns whether a set holds a member.
    + fn sismember(key: String, member: String) bool !Error
    // Returns every member of a set, in no particular order.
    + fn smembers(key: String) Array[String] !Error
    // Returns whether each of `members` is in the set, in the same order. Needs Redis 6.2 or newer.
    + fn smismember(key: String, members: Array[String]) Array[bool] !Error
    // Moves a member from one set to another and returns whether it was there.
    + fn smove(key: String, to: String, member: String) bool !Error
    // Takes a random member off a set, or null when it is empty.
    + fn spop(key: String) ?String !Error
    // Takes up to `count` random members off a set.
    + fn spop_many(key: String, count: uint) Array[String] !Error
    // Publishes a message to a sharded channel and returns how many subscribers received it.
    + fn spublish(channel: String, message: String) uint !Error
    // Returns a random member without removing it, or null when the set is empty.
    + fn srandmember(key: String) ?String !Error
    // Returns `count` random members without removing them. A negative `count` may return the same member several times.
    + fn srandmembers(key: String, count: int) Array[String] !Error
    // Removes a member from a set and returns whether it was there.
    + fn srem(key: String, member: String) bool !Error
    // Removes several members from a set and returns how many were there.
    + fn srem_many(key: String, members: Array[String]) uint !Error
    // Reads one page of a set.
    + fn sscan(key: String, cursor: uint (0), pattern: String (""), count: uint (0)) (uint, Array[String]) !Error
    // Walks every member of a set, a page at a time.
    + fn sscan_iter(key: String, pattern: String (""), count: uint (0)) ScanIterator
    // Returns the length of the value of a key, or 0 when it does not exist.
    + fn strlen(key: String) uint !Error
    // Returns the members of all of `keys` together.
    + fn sunion(keys: Array[String]) Array[String] !Error
    // Stores the members of all of `keys` in `to` and returns how many there are.
    + fn sunionstore(to: String, keys: Array[String]) uint !Error
    // Alters the last access time of a key and returns whether it existed.
    + fn touch(key: String) bool !Error
    // Alters the last access time of several keys and returns how many existed.
    + fn touch_many(keys: Array[String]) uint !Error
    // Returns the seconds a key still has to live, -1 when it has no lifetime and -2 when it does not exist.
    + fn ttl(key: String) int !Error
    // Returns the type of a key: `string`, `list`, `set`, `zset`, `hash`, `stream`, or `none` when it does not exist.
    + fn type_of(key: String) String !Error
    // Removes a key asynchronously in the background and returns whether it existed.
    + fn unlink(key: String) bool !Error
    // Multi-key `UNLINK` across arbitrary hash slots, batched per cluster node via pipeline.
    + fn unlink_batch(keys: Array[String]) uint !Error
    // Removes several keys asynchronously in the background and returns how many existed.
    + fn unlink_many(keys: Array[String]) uint !Error
    // Acknowledges entries, so that the group stops counting them as pending.
    + fn xack(key: String, group: String, ids: Array[String]) uint !Error
    // Adds an entry to a stream and returns its id.
    + fn xadd(key: String, fields: Map[String], id: String ("*"), maxlen: uint (0), approximate: bool (true), nomkstream: bool (false)) String !Error
    // Scans the PEL starting at `start` and transfers ownership of entries idle for at least `min_idle_ms` to `consumer`. Needs Redis 6.2 or newer.
    + fn xautoclaim(key: String, group: String, consumer: String, min_idle_ms: uint, start: String ("0-0"), count: uint (0), just_id: bool (false)) AutoClaimResult !Error
    // Takes pending entries over for another consumer, when the one that holds them has not acknowledged them for `min_idle_ms`.
    + fn xclaim(key: String, group: String, consumer: String, min_idle_ms: uint, ids: Array[String]) Array[StreamEntry] !Error
    // Removes an entry and returns whether it was there.
    + fn xdel(key: String, id: String) bool !Error
    // Removes several entries from a stream and returns how many existed.
    + fn xdel_many(key: String, ids: Array[String]) uint !Error
    // Creates a consumer group on a stream.
    + fn xgroup_create(key: String, group: String, id: String ("$"), create_stream: bool (true)) bool !Error
    // Creates a consumer in a consumer group without reading, returning whether it was newly created (`XGROUP CREATECONSUMER`, Redis 6.2+).
    + fn xgroup_createconsumer(key: String, group: String, consumer: String) bool !Error
    // Removes a consumer from a consumer group and returns how many pending entries it held.
    + fn xgroup_delconsumer(key: String, group: String, consumer: String) uint !Error
    // Removes a consumer group and returns whether it was there.
    + fn xgroup_destroy(key: String, group: String) bool !Error
    // Sets the last delivered ID of a consumer group (`XGROUP SETID`).
    + fn xgroup_setid(key: String, group: String, id: String) void !Error
    // Returns information about all consumers in a consumer group (`XINFO CONSUMERS`).
    + fn xinfo_consumers(key: String, group: String) Array[Map[Value]] !Error
    // Returns information about all consumer groups of a stream (`XINFO GROUPS`).
    + fn xinfo_groups(key: String) Array[Map[Value]] !Error
    // Returns information about a stream (`XINFO STREAM`).
    + fn xinfo_stream(key: String) Map[Value] !Error
    // Returns how many entries a stream holds.
    + fn xlen(key: String) uint !Error
    // Returns what a group still owes: how many entries are pending, and who holds them.
    + fn xpending(key: String, group: String) PendingSummary !Error
    // Returns detailed pending entries in `[start, end]` for a consumer group, up to `count`.
    + fn xpending_range(key: String, group: String, start: String ("-"), end: String ("+"), count: uint (10), consumer: String (""), min_idle_ms: uint (0)) Array[PendingEntry] !Error
    // Returns the entries between two ids, oldest first.
    + fn xrange(key: String, start: String ("-"), end: String ("+"), count: uint (0)) Array[StreamEntry] !Error
    // Reads entries added after the ids given, from one or more streams.
    + fn xread(streams: Map[String], count: uint (0), block_ms: uint (0), block: bool (false)) Array[StreamEntries] !Error
    // Reads entries for one consumer of a group.
    + fn xreadgroup(group: String, consumer: String, streams: Map[String], count: uint (0), block_ms: uint (0), block: bool (false), no_ack: bool (false)) Array[StreamEntries] !Error
    // Returns the entries between two ids, newest first. `start` is the higher id here.
    + fn xrevrange(key: String, start: String ("+"), end: String ("-"), count: uint (0)) Array[StreamEntry] !Error
    // Trims a stream to `maxlen` entries and returns how many were removed.
    + fn xtrim(key: String, maxlen: uint, approximate: bool (true), limit: uint (0)) uint !Error
    // Trims entries with IDs lower than `min_id` and returns how many were removed.
    + fn xtrim_minid(key: String, min_id: String, approximate: bool (true), limit: uint (0)) uint !Error
    // Adds a member to a sorted set, or changes its score, and returns whether it was added (or changed when `ch` is true).
    + fn zadd(key: String, score: float, member: String, nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false), ch: bool (false)) bool !Error
    // Adds several members with their scores and returns how many were added (or changed with `ch`).
    + fn zadd_many(key: String, members: Map[float], nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false), ch: bool (false)) uint !Error
    // Returns how many members a sorted set has.
    + fn zcard(key: String) uint !Error
    // Returns how many members have a score between `min` and `max`.
    + fn zcount(key: String, min: String ("-inf"), max: String ("+inf")) uint !Error
    // Returns the difference between the first sorted set and all successive sets. Needs Redis 6.2+.
    + fn zdiff(keys: Array[String]) Array[String] !Error
    // Stores the difference between the first sorted set and successive sets in `to`. Needs Redis 6.2+.
    + fn zdiffstore(to: String, keys: Array[String]) uint !Error
    // Adds `amount` to the score of a member and returns its new score.
    + fn zincr_by(key: String, amount: float, member: String) float !Error
    // Returns the intersection of `keys` without storing it. Needs Redis 6.2 or newer.
    + fn zinter(keys: Array[String], weights: Array[float] (.{}), aggregate: String ("")) Array[String] !Error
    // Computes the intersection of `keys`, stores it in `to`, and returns the resulting cardinality.
    + fn zinterstore(to: String, keys: Array[String], weights: Array[float] (.{}), aggregate: String ("")) uint !Error
    // Returns the number of members in lexicographical range `[min, max]`.
    + fn zlexcount(key: String, min: String ("-"), max: String ("+")) uint !Error
    // Returns the scores of several members; a missing member becomes null. Needs Redis 6.2 or newer.
    + fn zmscore(key: String, members: Array[String]) Array[?float] !Error
    // Takes the member with the highest score off the set, or null when it is empty.
    + fn zpopmax(key: String) ?ScoredMember !Error
    // Takes up to `count` members with the highest scores off the set.
    + fn zpopmax_many(key: String, count: uint) Array[ScoredMember] !Error
    // Takes the member with the lowest score off the set, or null when it is empty.
    + fn zpopmin(key: String) ?ScoredMember !Error
    // Takes up to `count` members with the lowest scores off the set.
    + fn zpopmin_many(key: String, count: uint) Array[ScoredMember] !Error
    // Returns a random member from a sorted set, or null when empty. Needs Redis 6.2+.
    + fn zrandmember(key: String) ?String !Error
    // Returns `count` random members from a sorted set. A negative `count` may repeat members. Needs Redis 6.2+.
    + fn zrandmembers(key: String, count: int) Array[String] !Error
    // Returns `count` random members with their scores from a sorted set. Needs Redis 6.2+.
    + fn zrandmembers_with_scores(key: String, count: int) Array[ScoredMember] !Error
    // Returns the members between two positions, lowest score first.
    + fn zrange(key: String, start: int (0), stop: int (-1), reverse: bool (false)) Array[String] !Error
    // Returns the members in lexicographical range `[min, max]` (when all elements share a score).
    + fn zrange_by_lex(key: String, min: String ("-"), max: String ("+"), offset: uint (0), count: uint (0), reverse: bool (false)) Array[String] !Error
    // Returns the members with a score between `min` and `max`.
    + fn zrange_by_score(key: String, min: String ("-inf"), max: String ("+inf"), offset: uint (0), count: uint (0), reverse: bool (false)) Array[String] !Error
    // The same as `zrange_by_score`, with the score of every member.
    + fn zrange_by_score_with_scores(key: String, min: String ("-inf"), max: String ("+inf"), offset: uint (0), count: uint (0), reverse: bool (false)) Array[ScoredMember] !Error
    // The same as `zrange`, with the score of every member.
    + fn zrange_with_scores(key: String, start: int (0), stop: int (-1), reverse: bool (false)) Array[ScoredMember] !Error
    // Stores the result of `ZRANGE` into `destination` and returns the number of stored elements.
    + fn zrangestore(destination: String, source: String, min: String, max: String, by_score: bool (false), by_lex: bool (false), reverse: bool (false), offset: uint (0), count: uint (0)) uint !Error
    // Returns the position of a member, counted from the lowest score, or null when it is not in the set.
    + fn zrank(key: String, member: String) ?uint !Error
    // Removes a member and returns whether it was there.
    + fn zrem(key: String, member: String) bool !Error
    // Removes the members in lexicographical range `[min, max]` and returns how many were removed.
    + fn zrem_by_lex(key: String, min: String, max: String) uint !Error
    // Removes the members between two positions and returns how many were removed.
    + fn zrem_by_rank(key: String, start: int, stop: int) uint !Error
    // Removes the members with a score between `min` and `max` and returns how many were removed.
    + fn zrem_by_score(key: String, min: String ("-inf"), max: String ("+inf")) uint !Error
    // Removes several members and returns how many were there.
    + fn zrem_many(key: String, members: Array[String]) uint !Error
    // Returns the position of a member, counted from the highest score.
    + fn zrevrank(key: String, member: String) ?uint !Error
    // Reads one page of a sorted set, as members with their scores.
    + fn zscan(key: String, cursor: uint (0), pattern: String (""), count: uint (0)) (uint, Array[ScoredMember]) !Error
    // Walks every member and score of a sorted set, a page at a time.
    + fn zscan_iter(key: String, pattern: String (""), count: uint (0)) ZsetScanIterator
    // Returns the score of a member, or null when it is not in the set.
    + fn zscore(key: String, member: String) ?float !Error
    // Returns the union of `keys` without storing it. Needs Redis 6.2 or newer.
    + fn zunion(keys: Array[String], weights: Array[float] (.{}), aggregate: String ("")) Array[String] !Error
    // Computes the union of `keys`, stores it in `to`, and returns the resulting cardinality.
    + fn zunionstore(to: String, keys: Array[String], weights: Array[float] (.{}), aggregate: String ("")) uint !Error
}
```

### Cluster

A client for a Redis Cluster.

It knows which node serves which of the 16384 slots, keeps a `Pool` per node, and sends
every command to the node of its key. When a slot moved it follows the `MOVED` or `ASK`
answer, and after a lost connection, `TRYAGAIN` or `CLUSTERDOWN` it waits a little and
tries again. It has the same command methods as a `Connection`.

```valk
let cluster = redis.connect_cluster(redis.ClusterConfig {
    nodes: .{ "10.0.0.1:6379", "10.0.0.2:6379" }
}) ! panic("%{E.message}")
cluster.set("user:1", "Ada") ! panic("%{E.message}")
```

The keys of one command must share a slot; give them the same hash tag, as in
`{user:1}:name` and `{user:1}:mail`. Like a `Pool`, a cluster client belongs to one thread,
and the coroutines of that thread can share it.

#### config

The settings this client was made with.

#### refreshes

How many times the slot map was read from the cluster.

#### append

Appends to a key and returns the new length.

#### bitcount

Counts the number of set bits (population counting) in a string.

`start` and `end` default to the whole string. Setting `by_bit: true` interprets them as
bit offsets instead of byte offsets (Redis 7.0+).

#### bitop

Performs a bitwise operation (`"AND"`, `"OR"`, `"XOR"`, or `"NOT"`) between `keys` and
stores the result in `destination`, returning the byte length of the stored string.

#### bitpos

Returns the position of the first bit set to `bit` in a string, or -1 if not found.

Setting `by_bit: true` interprets `start` and `end` as bit offsets (Redis 7.0+).

#### blmove

Blocking variant of `lmove`. Waits up to `timeout_seconds` (0 waits forever) for an
element to become available in `source`. Needs Redis 6.2 or newer.

#### blpop

Waits for a value at the head of a list and takes it off.

Returns null when `timeout_seconds` passes without one; 0 waits forever. The wait happens
on the server, so the connection is busy until it ends.

#### blpop_many

Waits for a value at the head of any of `keys`, in the order given.

Returns the key it came from and the value, or null when `timeout_seconds` passes.

#### brpop

Waits for a value at the tail of a list and takes it off.

#### brpop_many

Waits for a value at the tail of any of `keys`, in the order given.

#### bzpopmax

Blocking pop of the highest-scored member from the first non-empty sorted set in `keys`.
Returns null when `timeout_seconds` elapses (0 waits forever).

#### bzpopmin

Blocking pop of the lowest-scored member from the first non-empty sorted set in `keys`.
Returns null when `timeout_seconds` elapses (0 waits forever).

#### close

Closes the pools to every node. Connections that are handed out close when they come back.

#### connection_for

Takes a connection to the primary of `key` out of its pool, for what needs one
connection for several commands: a transaction, a blocking command or a subscription.
Give it back with `put`.

```valk
let con = cluster.connection_for("{user:1}") ! panic("%{E.message}")
defer cluster.put(con)
con.multi() ! panic("%{E.message}")
con.queue(.{ "INCR", "{user:1}:visits" }) ! panic("%{E.message}")
con.queue(.{ "SET", "{user:1}:seen", "now" }) ! panic("%{E.message}")
con.exec() ! panic("%{E.message}")
```

The connection does not follow redirects: every key it touches must share the slot of
`key`, and a slot that moves in the meantime throws `cluster`.

#### copy_key

Copies the value stored at `source` to `destination` and returns whether it was copied.

Optional `db` selects another destination database (standalone only). Needs Redis 6.2+.

#### dbsize

Returns how many keys the cluster holds.

#### decr

Takes 1 off a number held at a key and returns the result.

#### decr_by

Takes `amount` off a number held at a key and returns the result.

#### del

Removes a key and returns whether it existed.

#### del_batch

Multi-key `DEL` across arbitrary hash slots, batched per cluster node via pipeline.

#### del_many

Removes several keys and returns how many existed.

#### dump

Serializes the value stored at `key` in a Redis-specific format, or returns null if missing.

#### eval

Runs a Lua script on the server and returns its reply.

The keys the script touches belong in `keys`, where the script reads them as `KEYS[1]`
and further; everything else goes in `args`, which the script reads as `ARGV[1]`. Use a
`Script` to send the body only once.

#### eval_ro

Read-only variant of `eval` (`EVAL_RO`, Redis 7.0+). May be routed to replicas on a cluster.

#### evalsha

Runs a script the server already has, by its SHA-1. Throws `server` with the code
`NOSCRIPT` when it does not have it.

#### evalsha_ro

Read-only variant of `evalsha` (`EVALSHA_RO`, Redis 7.0+). May be routed to replicas.

#### exists

Returns whether a key exists.

#### exists_many

Returns how many of `keys` exist. A key present several times counts each time.

#### expire

Gives a key a lifetime in seconds and returns whether it was set.

Optional `nx`/`xx`/`gt`/`lt` condition flags need Redis 7.0 or newer.

#### expire_at

Makes a key expire at a Unix time in seconds.

Optional `nx`/`xx`/`gt`/`lt` condition flags need Redis 7.0 or newer.

#### expire_time

Returns the absolute Unix timestamp in seconds at which the key will expire, -1 if it has
no expiration, or -2 if it does not exist. Needs Redis 7.0 or newer.

#### fcall

Invokes a loaded Redis Function (`FCALL`, Redis 7.0+).

#### fcall_ro

Read-only variant of `fcall` (`FCALL_RO`, Redis 7.0+). May be routed to replicas.

#### flushall

Removes every key from every primary; a cluster has one database, so this is `flushdb`.

#### flushdb

Removes every key from every primary. Set `async_mode: true` to free memory in the background.

#### function_delete

Deletes a Redis Functions library on every primary (Redis 7.0+).

#### function_flush

Deletes all Redis Functions libraries on every primary (Redis 7.0+).

#### function_load

Loads a Redis Functions library on every primary and returns its name (Redis 7.0+).

#### geoadd

Adds a geospatial item (longitude, latitude, member) to `key` and returns whether it is new
(or changed when `ch` is true).

#### geoadd_many

Adds several geospatial items to `key` and returns how many were added (or changed with `ch`).

#### geodist

Returns the distance between `member1` and `member2` in `unit` (`"m"`, `"km"`, `"ft"`,
or `"mi"`), or null if either member is missing.

#### geohash

Returns standard 11-character Geohash strings for each member; missing members are null.

#### geopos

Returns the longitude and latitude of each member in `members`; missing members are null.

#### geosearch

Searches a geospatial index by radius or bounding box. Needs Redis 6.2 or newer.

#### geosearchstore

Searches `source` like `geosearch` and stores the results in `destination`, returning the
number of stored elements. Needs Redis 6.2 or newer.

#### get

Returns the value of a key, or null when it does not exist.

#### get_bytes

Zero-copy `GET` taking a byte slice key, routed by `key_slot_bytes(key)`.

#### get_into

Buffer-reusing `GET` routed to the cluster slot of `key`.

#### get_stream

Streams the value of `key` directly from the owning cluster node into `out` in O(64KB)
memory. Follows `MOVED` / `ASK` redirects before writing any bytes to `out`.

#### getbit

Returns the bit value at `offset` in the string value stored at `key`.

#### getdel

Returns a key and deletes it. Needs Redis 6.2 or newer.

#### getex

Returns the value of a key and optionally updates or removes its expiration.

Needs Redis 6.2 or newer.

#### getrange

Returns the substring of the string stored at `key` between `start` and `end` (inclusive).

#### getset

Sets a key and returns what it held before.

#### hdel

Removes one field of a hash and returns whether it existed.

#### hdel_many

Removes several fields of a hash and returns how many existed.

#### hexists

Returns whether a hash has a field.

#### hexpire

Sets a lifetime in seconds on specific hash `fields`. Returns per-field status codes
(`1` set, `0` condition not met, `2` expired immediately, `-2` missing). Needs Redis 7.4+.

#### hexpire_at

Sets an absolute Unix expiration timestamp in seconds on specific hash `fields`. Needs Redis 7.4+.

#### hget

Returns one field of a hash, or null when the field or the key does not exist.

#### hgetall

Returns every field of a hash with its value, or an empty map when the key does not exist.

#### hincr_by

Adds `amount` to a number held in a field and returns the result.

#### hincr_by_float

Adds a floating point `amount` to a number held in a field and returns the result.

#### hkeys

Returns the field names of a hash.

#### hlen

Returns how many fields a hash has.

#### hmget

Returns the values of several fields; a field that does not exist becomes null.

#### hpersist

Removes the expiration from specific hash `fields` (`1` persisted, `-1` no expiry, `-2` missing).
Needs Redis 7.4+.

#### hpexpire

Sets a lifetime in milliseconds on specific hash `fields`. Needs Redis 7.4+.

#### hpexpire_at

Sets an absolute Unix expiration timestamp in milliseconds on specific hash `fields`. Needs Redis 7.4+.

#### hpttl

Returns the remaining TTL in milliseconds for each field (`-1` no expiry, `-2` missing). Needs Redis 7.4+.

#### hrandfield

Returns a random field name from a hash, or null when the key does not exist. Needs Redis 6.2+.

#### hrandfields

Returns `count` random field names from a hash. A negative `count` may repeat fields.
Needs Redis 6.2+.

#### hrandfields_with_values

Returns `count` random fields with their values from a hash. Needs Redis 6.2+.

#### hscan

Reads one page of a hash, as fields with their values.

#### hscan_iter

Walks every field and value of a hash, a page at a time.

#### hset

Sets one field of a hash and returns whether the field is new.

#### hset_many

Sets several fields of a hash and returns how many of them are new.

#### hsetnx

Sets one field of a hash only when it does not exist yet.

#### hstrlen

Returns the string length of the value associated with `field` in a hash, or 0 if missing.

#### httl

Returns the remaining TTL in seconds for each field (`-1` no expiry, `-2` missing). Needs Redis 7.4+.

#### hvals

Returns the values of a hash.

#### incr

Adds 1 to a number held at a key and returns the result. A missing key counts as 0.

#### incr_by

Adds `amount` to a number held at a key and returns the result.

#### incr_by_float

Adds a floating point `amount` to a number held at a key and returns the result.

#### keys

Returns every key matching a glob pattern, from every primary.

This blocks each node while it walks its keys; `scan_iter` does not.

#### lindex

Returns the value at an offset of a list, or null when the offset lies outside it.

#### linsert

Inserts `element` before or after `pivot` in the list, returning the new length (or -1 if
`pivot` was not found, 0 if the key does not exist).

#### llen

Returns how many values a list holds.

#### lmove

Atomically pops an element from `source` (`LEFT` when `from_left`, `RIGHT` otherwise)
and pushes it to `destination` (`LEFT` when `to_left`, `RIGHT` otherwise).

Needs Redis 6.2 or newer. Returns null when `source` is empty.

#### lpop

Takes the first value off a list, or null when it is empty.

#### lpop_many

Takes up to `count` values off the head of a list. Needs Redis 6.2 or newer.

#### lpos

Returns the index of the first matching `element` in a list, or null when not found.
Needs Redis 6.0.6 or newer.

#### lpos_many

Returns up to `count` matching indices of `element` in a list (0 returns all matches).
Needs Redis 6.0.6 or newer.

#### lpush

Adds a value at the head of a list and returns its new length.

#### lpush_many

Adds several values at the head of a list, the last one ending up first.

#### lpushx

Adds a value at the head of a list only if the key already exists and holds a list.

#### lrange

Returns the values of a list between two offsets. Negative offsets count from the end, so
`lrange(key, 0, -1)` is the whole list.

#### lrem

Removes values equal to `value` and returns how many were removed.

`count` above 0 removes that many from the head, below 0 that many from the tail, and 0
removes every one of them.

#### lset

Writes the value at an offset of a list. Throws `server` when the offset lies outside it.

#### ltrim

Keeps only the values between two offsets and removes the rest.

#### memory_usage

Returns the number of bytes that a key and its value require in RAM, or null if missing.

#### mget

Returns the values of several keys at once; a key that does not exist becomes null.

#### mget_batch

Multi-key `GET` across arbitrary hash slots, batched per cluster node via pipeline.

Unlike `mget` (which requires all keys to share a single slot for atomicity), `mget_batch`
works on keys in any slots and returns values in the exact order of `keys`.

#### mset

Sets several keys at once.

#### mset_batch

Multi-key `SET` across arbitrary hash slots, batched per cluster node via pipeline.

#### msetnx

Sets several keys at once only if none of them exist, returning whether they were written.

#### persist

Removes the lifetime of a key, so that it stays until it is deleted.

#### pexpire

Gives a key a lifetime in milliseconds and returns whether it was set.

Optional `nx`/`xx`/`gt`/`lt` condition flags need Redis 7.0 or newer.

#### pexpire_at

Makes a key expire at a Unix time in milliseconds.

Optional `nx`/`xx`/`gt`/`lt` condition flags need Redis 7.0 or newer.

#### pexpire_time

Returns the absolute Unix timestamp in milliseconds at which the key will expire, -1 if it
has no expiration, or -2 if it does not exist. Needs Redis 7.0 or newer.

#### pfadd

Adds `elements` to the HyperLogLog stored at `key` and returns whether its internal
cardinality estimate changed.

#### pfcount

Returns the approximated cardinality of the union of the HyperLogLogs at `keys`.

#### pfmerge

Merges multiple HyperLogLog values into `destination`.

#### ping

Sends `PING` to every primary and returns whether all of them answered.

#### pipeline

Starts a pipeline: commands are sent per node in one go.

#### primaries

Returns the addresses of the primaries, as `host:port`.

#### primary_for

Returns the address of the primary that serves the slot of `key`, as `host:port`.

#### pttl

Returns the milliseconds a key still has to live, -1 when it has no lifetime and -2 when
it does not exist.

#### publish

Publishes a message and returns how many subscribers the server handed it to.

On a cluster, the message reaches the subscribers of every node, and the count is that
of the node it was sent to.

#### put

Gives back a connection from `connection_for`.

#### refresh

Reads which node serves which slot from the cluster again.

This happens by itself when the cluster answers that a slot moved; call it after
changing the cluster from elsewhere to skip the redirects.

#### rename

Renames a key. Throws `server` when the key does not exist.

#### rename_nx

Renames a key when the new name is free, and returns whether it was renamed.

#### restore

Creates a key from a `dump`-serialized value with a TTL in milliseconds (0 for no expiry).

#### rpop

Takes the last value off a list, or null when it is empty.

#### rpop_many

Takes up to `count` values off the tail of a list. Needs Redis 6.2 or newer.

#### rpoplpush

Takes the last value off one list and puts it at the head of another.

#### rpush

Adds a value at the tail of a list and returns its new length.

#### rpush_many

Adds several values at the tail of a list, in order.

#### rpushx

Adds a value at the tail of a list only if the key already exists and holds a list.

#### run

Runs one command on the node of its key and returns the reply.

A command without a key goes to one of the primaries. `MULTI`, `WATCH` and the
subscribe commands need a connection of their own: see `connection_for`.

#### run_on_primaries

Runs a command on every primary and returns their replies, in the order of `primaries`.

#### run_raw

The same as `run`, but an error reply is returned as a `Value` of type `error` instead
of thrown.

#### sadd

Adds a member to a set and returns whether it is new.

#### sadd_many

Adds several members to a set and returns how many are new.

#### scan_iter

Walks every key of the cluster, one primary after the other.

#### scard

Returns how many members a set has.

#### script_load

Stores a script on every primary and returns its SHA-1.

#### sdiff

Returns the members of the first key that the other keys do not hold.

#### sdiffstore

Stores the difference of `keys` in `to` and returns how many members there are.

#### set

Sets the value of a key and returns whether it was written.

`expire_seconds` or `expire_ms` give the key a lifetime, `if_not_exists` only writes a
new key and `if_exists` only an existing one, so that either can return false.
`keep_ttl` keeps the lifetime the key already had.

#### set_bytes

Zero-copy `SET` taking byte slices directly, routed by `key_slot_bytes(key)`.

#### set_get

Sets `key` to `value` and returns its previous value (`SET ... GET`), or null if it did
not exist. Needs Redis 6.2 or newer.

#### set_options

Sets `key` to `value` with full `SET` options (`EX`, `PX`, `EXAT`, `PXAT`, `NX`, `XX`,
`KEEPTTL`, `GET`).

Returns the server reply (`"OK"` or null normally, or the previous value when `options.get`
is true).

#### setbit

Sets or clears the bit at `offset` in the string value stored at `key`, returning the
original bit value.

#### setex

Sets a key with a lifetime in seconds.

#### setnx

Sets a key only when it does not exist yet, and returns whether it was written.

#### setrange

Overwrites part of the string stored at `key` starting at `offset` and returns the new
byte length of the string.

#### sinter

Returns the members that every one of `keys` holds.

#### sintercard

Returns the cardinality of the intersection of `keys`, optionally stopping at `limit`
(0 is unlimited). Needs Redis 7.0 or newer.

#### sinterstore

Stores the members that every one of `keys` holds in `to` and returns how many there are.

#### sismember

Returns whether a set holds a member.

#### smembers

Returns every member of a set, in no particular order.

#### smismember

Returns whether each of `members` is in the set, in the same order. Needs Redis 6.2 or newer.

#### smove

Moves a member from one set to another and returns whether it was there.

#### spop

Takes a random member off a set, or null when it is empty.

#### spop_many

Takes up to `count` random members off a set.

#### spublish

Publishes a message to a sharded channel and returns how many subscribers received it.

Needs Redis 7.0 or newer. On a cluster, the command is routed to the slot of `channel`.

#### srandmember

Returns a random member without removing it, or null when the set is empty.

#### srandmembers

Returns `count` random members without removing them. A negative `count` may return the
same member several times.

#### srem

Removes a member from a set and returns whether it was there.

#### srem_many

Removes several members from a set and returns how many were there.

#### sscan

Reads one page of a set.

#### sscan_iter

Walks every member of a set, a page at a time.

#### strlen

Returns the length of the value of a key, or 0 when it does not exist.

#### sunion

Returns the members of all of `keys` together.

#### sunionstore

Stores the members of all of `keys` in `to` and returns how many there are.

#### touch

Alters the last access time of a key and returns whether it existed.

#### touch_many

Alters the last access time of several keys and returns how many existed.

#### ttl

Returns the seconds a key still has to live, -1 when it has no lifetime and -2 when it
does not exist.

#### type_of

Returns the type of a key: `string`, `list`, `set`, `zset`, `hash`, `stream`, or `none`
when it does not exist.

#### unlink

Removes a key asynchronously in the background and returns whether it existed.

#### unlink_batch

Multi-key `UNLINK` across arbitrary hash slots, batched per cluster node via pipeline.

#### unlink_many

Removes several keys asynchronously in the background and returns how many existed.

#### xack

Acknowledges entries, so that the group stops counting them as pending.

#### xadd

Adds an entry to a stream and returns its id.

`id` is `*` for an id from the clock, which is what a stream is normally used with, or an
id of your own. `maxlen` above 0 trims the stream to roughly that many entries, which is
how a stream is kept from growing without end; `approximate` false trims it exactly, at
a price. `nomkstream` avoids creating the stream when it does not exist yet (Redis 6.2+),
returning `""` if the key was missing.

#### xautoclaim

Scans the PEL starting at `start` and transfers ownership of entries idle for at least
`min_idle_ms` to `consumer`. Needs Redis 6.2 or newer.

#### xclaim

Takes pending entries over for another consumer, when the one that holds them has not
acknowledged them for `min_idle_ms`.

This is how the work of a consumer that died is picked up again.

#### xdel

Removes an entry and returns whether it was there.

#### xdel_many

Removes several entries from a stream and returns how many existed.

#### xgroup_create

Creates a consumer group on a stream.

`id` is where the group starts reading: `$` for entries added from now on, `0` for the
whole stream. `create_stream` creates the stream when it does not exist yet. Returns
false when the group was already there.

#### xgroup_createconsumer

Creates a consumer in a consumer group without reading, returning whether it was newly
created (`XGROUP CREATECONSUMER`, Redis 6.2+).

#### xgroup_delconsumer

Removes a consumer from a consumer group and returns how many pending entries it held.

#### xgroup_destroy

Removes a consumer group and returns whether it was there.

#### xgroup_setid

Sets the last delivered ID of a consumer group (`XGROUP SETID`).

#### xinfo_consumers

Returns information about all consumers in a consumer group (`XINFO CONSUMERS`).

#### xinfo_groups

Returns information about all consumer groups of a stream (`XINFO GROUPS`).

#### xinfo_stream

Returns information about a stream (`XINFO STREAM`).

#### xlen

Returns how many entries a stream holds.

#### xpending

Returns what a group still owes: how many entries are pending, and who holds them.

#### xpending_range

Returns detailed pending entries in `[start, end]` for a consumer group, up to `count`.

Optionally filter to one `consumer` or entries idle for at least `min_idle_ms` (Redis 6.2+).

#### xrange

Returns the entries between two ids, oldest first.

`-` and `+` are the lowest and highest possible id, so the default reads the whole
stream. An id with a `(` in front of it is not included.

#### xread

Reads entries added after the ids given, from one or more streams.

`streams` maps every stream to the last id that was read from it; `$` means everything
added from now on, which only makes sense together with `block_ms`. `block_ms` above 0
waits that long for an entry, and 0 in `block_ms` with `block` true waits forever.
Returns an empty array when nothing arrived or `streams` is empty.

```valk
let last = "$"
while true {
    let results = con.xread(.{ "events" => last }, 10, 2000) ! break
    each results as result {
        each result.entries as entry {
            println(entry.id + ": " + (entry.fields.get("type") ! ""))
            last = entry.id
        }
    }
}
```

#### xreadgroup

Reads entries for one consumer of a group.

`streams` maps every stream to `>` for entries no other consumer has been given, or to
an id to re-read what this consumer already holds and has not acknowledged. Every entry
handed out stays pending until `xack`, so that an entry whose consumer died can be
claimed by another with `xclaim` or `xautoclaim`.

#### xrevrange

Returns the entries between two ids, newest first. `start` is the higher id here.

#### xtrim

Trims a stream to `maxlen` entries and returns how many were removed.

`limit` caps the maximum number of entries evicted in a single call when `approximate` is
true (Redis 6.2+).

#### xtrim_minid

Trims entries with IDs lower than `min_id` and returns how many were removed.

Needs Redis 6.2 or newer.

#### zadd

Adds a member to a sorted set, or changes its score, and returns whether it was added
(or changed when `ch` is true).

Optional flags: `nx` (add only), `xx` (update only), `gt` (update if new > current, Redis 6.2+),
`lt` (update if new < current, Redis 6.2+), and `ch` (count changed elements as well as added).

#### zadd_many

Adds several members with their scores and returns how many were added (or changed with `ch`).

#### zcard

Returns how many members a sorted set has.

#### zcount

Returns how many members have a score between `min` and `max`.

The bounds are written as Redis writes them: a number, `-inf`, `+inf`, or a number with a
`(` in front of it for a bound that is not included.

#### zdiff

Returns the difference between the first sorted set and all successive sets. Needs Redis 6.2+.

#### zdiffstore

Stores the difference between the first sorted set and successive sets in `to`. Needs Redis 6.2+.

#### zincr_by

Adds `amount` to the score of a member and returns its new score.

#### zinter

Returns the intersection of `keys` without storing it. Needs Redis 6.2 or newer.

#### zinterstore

Computes the intersection of `keys`, stores it in `to`, and returns the resulting cardinality.

Optional `weights` multiply each input set's scores; `aggregate` may be `"SUM"`, `"MIN"`,
or `"MAX"`.

#### zlexcount

Returns the number of members in lexicographical range `[min, max]`.

#### zmscore

Returns the scores of several members; a missing member becomes null. Needs Redis 6.2 or newer.

#### zpopmax

Takes the member with the highest score off the set, or null when it is empty.

#### zpopmax_many

Takes up to `count` members with the highest scores off the set.

#### zpopmin

Takes the member with the lowest score off the set, or null when it is empty.

#### zpopmin_many

Takes up to `count` members with the lowest scores off the set.

#### zrandmember

Returns a random member from a sorted set, or null when empty. Needs Redis 6.2+.

#### zrandmembers

Returns `count` random members from a sorted set. A negative `count` may repeat members.
Needs Redis 6.2+.

#### zrandmembers_with_scores

Returns `count` random members with their scores from a sorted set. Needs Redis 6.2+.

#### zrange

Returns the members between two positions, lowest score first.

Negative positions count from the end, so `zrange(key, 0, -1)` is every member.
Setting `reverse: true` uses `ZRANGE ... REV`, which needs Redis 6.2 or newer.

#### zrange_by_lex

Returns the members in lexicographical range `[min, max]` (when all elements share a score).

Bounds use `-`, `+`, `[value`, or `(value`. Set `reverse: true` for descending order.

#### zrange_by_score

Returns the members with a score between `min` and `max`.

Lowest score first by default; set `reverse: true` for highest score first (`min` is
still the lower bound and `max` the upper bound). `count` above 0 returns at most that
many members, starting at `offset`.

#### zrange_by_score_with_scores

The same as `zrange_by_score`, with the score of every member.

#### zrange_with_scores

The same as `zrange`, with the score of every member.

Setting `reverse: true` uses `ZRANGE ... REV`, which needs Redis 6.2 or newer.

#### zrangestore

Stores the result of `ZRANGE` into `destination` and returns the number of stored elements.

With `by_score` or `by_lex`, `min` is always the lower bound and `max` the upper bound
even when `reverse: true`. Needs Redis 6.2 or newer.

#### zrank

Returns the position of a member, counted from the lowest score, or null when it is not
in the set.

#### zrem

Removes a member and returns whether it was there.

#### zrem_by_lex

Removes the members in lexicographical range `[min, max]` and returns how many were removed.

#### zrem_by_rank

Removes the members between two positions and returns how many were removed.

#### zrem_by_score

Removes the members with a score between `min` and `max` and returns how many were
removed.

#### zrem_many

Removes several members and returns how many were there.

#### zrevrank

Returns the position of a member, counted from the highest score.

#### zscan

Reads one page of a sorted set, as members with their scores.

#### zscan_iter

Walks every member and score of a sorted set, a page at a time.

#### zscore

Returns the score of a member, or null when it is not in the set.

#### zunion

Returns the union of `keys` without storing it. Needs Redis 6.2 or newer.

#### zunionstore

Computes the union of `keys`, stores it in `to`, and returns the resulting cardinality.

Optional `weights` multiply each input set's scores; `aggregate` may be `"SUM"`, `"MIN"`,
or `"MAX"`.

```js
// Where to find a Redis Cluster, and how to talk to its nodes.
+ class ClusterConfig {
    // Whether each node pool checks an idle connection with `PING` before handing it out.
    + check_on_get: bool
    // Client name sent with `CLIENT SETNAME` on each node connection, or "" to skip.
    + client_name: String
    // Maximum size of a single bulk string reply in bytes. 0 removes the limit.
    + max_bulk_size: uint
    // The greatest number of connections to one node. 0 is no limit.
    + max_connections: uint
    // Maximum nesting depth of a RESP reply. 0 uses the default (64).
    + max_depth: uint
    // How many idle connections are kept per node.
    + max_idle: uint
    // Maximum time an idle connection is kept per node, in milliseconds. 0 is no limit.
    + max_idle_time_ms: uint
    // Maximum number of items in a single RESP aggregate. 0 removes the limit.
    + max_items: uint
    // Maximum total lifetime of a connection per node, in milliseconds. 0 is no limit.
    + max_lifetime_ms: uint
    // Maximum length of a single RESP header/simple-string line in bytes. 0 removes the limit.
    + max_line_length: uint
    // Maximum number of queued out-of-band push messages per connection. 0 removes the limit.
    + max_pushes: uint
    // How many `MOVED` and `ASK` redirects one command may follow.
    + max_redirects: uint
    // How many times a command is sent again after a lost connection, `TRYAGAIN` or `CLUSTERDOWN`.
    + max_retries: uint
    // Some nodes of the cluster, as `host:port` (or `[ipv6]:port`). One that answers is enough: it tells where the others are.
    + nodes: Array[String]
    // The password, or "" for a cluster without one.
    + password: String
    // The protocol to speak: 2 or 3.
    + protocol: uint
    // Whether commands that only read go to the replicas of a slot, which may be a moment behind their primary.
    + read_from_replicas: bool
    // Default socket read timeout after connecting, in milliseconds. 0 waits forever.
    + read_timeout_ms: uint
    // The wait before the first retry in milliseconds; it doubles with every retry, up to a second.
    + retry_delay_ms: uint
    // How long connecting to a node may take, in milliseconds.
    + timeout_ms: uint
    // TLS settings, or null for connections without TLS.
    + tls: ?TlsOptions
    // The ACL user name, or "" to log in with the password alone.
    + username: String
    // How long a node pool waits for a connection when at `max_connections`, in milliseconds.
    + wait_timeout_ms: uint
    // Default socket write timeout after connecting, in milliseconds. 0 waits forever.
    + write_timeout_ms: uint
}
```

### ClusterConfig

Where to find a Redis Cluster, and how to talk to its nodes.

The login and TLS settings are the same for every node.

#### check_on_get

Whether each node pool checks an idle connection with `PING` before handing it out.

#### client_name

Client name sent with `CLIENT SETNAME` on each node connection, or "" to skip.

#### max_bulk_size

Maximum size of a single bulk string reply in bytes. 0 removes the limit.

#### max_connections

The greatest number of connections to one node. 0 is no limit.

#### max_depth

Maximum nesting depth of a RESP reply. 0 uses the default (64).

#### max_idle

How many idle connections are kept per node.

#### max_idle_time_ms

Maximum time an idle connection is kept per node, in milliseconds. 0 is no limit.

#### max_items

Maximum number of items in a single RESP aggregate. 0 removes the limit.

#### max_lifetime_ms

Maximum total lifetime of a connection per node, in milliseconds. 0 is no limit.

#### max_line_length

Maximum length of a single RESP header/simple-string line in bytes. 0 removes the limit.

#### max_pushes

Maximum number of queued out-of-band push messages per connection. 0 removes the limit.

#### max_redirects

How many `MOVED` and `ASK` redirects one command may follow.

#### max_retries

How many times a command is sent again after a lost connection, `TRYAGAIN` or
`CLUSTERDOWN`.

#### nodes

Some nodes of the cluster, as `host:port` (or `[ipv6]:port`). One that answers is enough:
it tells where the others are.

#### password

The password, or "" for a cluster without one.

#### protocol

The protocol to speak: 2 or 3.

#### read_from_replicas

Whether commands that only read go to the replicas of a slot, which may be a moment
behind their primary.

#### read_timeout_ms

Default socket read timeout after connecting, in milliseconds. 0 waits forever.

#### retry_delay_ms

The wait before the first retry in milliseconds; it doubles with every retry, up to a
second.

#### timeout_ms

How long connecting to a node may take, in milliseconds.

#### tls

TLS settings, or null for connections without TLS.

#### username

The ACL user name, or "" to log in with the password alone.

#### wait_timeout_ms

How long a node pool waits for a connection when at `max_connections`, in milliseconds.

#### write_timeout_ms

Default socket write timeout after connecting, in milliseconds. 0 waits forever.

```js
// Commands for a cluster, sent in one go per node.
+ class ClusterPipeline {
    // Adds a command. Nothing is sent until `exec`.
    + fn add(args: Array[String]) ClusterPipeline
    // Throws away the commands that were added but not sent.
    + fn clear() void
    // How many commands are waiting to be sent.
    + get count: uint
    // Queues `DECR key`.
    + fn decr(key: String) ClusterPipeline
    // Queues `DECRBY key amount`.
    + fn decr_by(key: String, amount: int) ClusterPipeline
    // Queues `DEL key`.
    + fn del(key: String) ClusterPipeline
    // Sends every command and returns their replies in order.
    + fn exec() Array[Value] !Error
    // Sends every command across cluster nodes and discards all replies.
    + fn exec_discard() void !Error
    // Queues `EXISTS key`.
    + fn exists(key: String) ClusterPipeline
    // Queues `EXPIRE key seconds`.
    + fn expire(key: String, seconds: uint) ClusterPipeline
    // Queues `GET key`.
    + fn get(key: String) ClusterPipeline
    // Queues `HDEL key field`.
    + fn hdel(key: String, field: String) ClusterPipeline
    // Queues `HGET key field`.
    + fn hget(key: String, field: String) ClusterPipeline
    // Queues `HGETALL key`.
    + fn hgetall(key: String) ClusterPipeline
    // Queues `HSET key field value`.
    + fn hset(key: String, field: String, value: String) ClusterPipeline
    // Queues `INCR key`.
    + fn incr(key: String) ClusterPipeline
    // Queues `INCRBY key amount`.
    + fn incr_by(key: String, amount: int) ClusterPipeline
    // Queues `LPOP key`.
    + fn lpop(key: String) ClusterPipeline
    // Queues `LPUSH key value`.
    + fn lpush(key: String, value: String) ClusterPipeline
    // Queues `PEXPIRE key milliseconds`.
    + fn pexpire(key: String, milliseconds: uint) ClusterPipeline
    // Queues `PING`.
    + fn ping() ClusterPipeline
    // Queues `PTTL key`.
    + fn pttl(key: String) ClusterPipeline
    // Queues `RPOP key`.
    + fn rpop(key: String) ClusterPipeline
    // Queues `RPUSH key value`.
    + fn rpush(key: String, value: String) ClusterPipeline
    // Queues `SADD key member`.
    + fn sadd(key: String, member: String) ClusterPipeline
    // Queues `SET key value` with optional expiry and condition flags.
    + fn set(key: String, value: String, expire_seconds: uint (0), expire_ms: uint (0), if_not_exists: bool (false), if_exists: bool (false), keep_ttl: bool (false)) ClusterPipeline
    // Queues `SREM key member`.
    + fn srem(key: String, member: String) ClusterPipeline
    // Queues `TTL key`.
    + fn ttl(key: String) ClusterPipeline
    // Queues `UNLINK key`.
    + fn unlink(key: String) ClusterPipeline
    // Queues `ZADD key score member`.
    + fn zadd(key: String, score: float, member: String) ClusterPipeline
    // Queues `ZREM key member`.
    + fn zrem(key: String, member: String) ClusterPipeline
}
```

### ClusterPipeline

Commands for a cluster, sent in one go per node.

The commands are grouped by the node of their key; every node gets its commands in one
write, and the replies come back in the order the commands were added. A command that met
a redirect or a lost connection is sent again on its own.

```valk
let pipe = cluster.pipeline()
pipe.add(.{ "SET", "a", 1 })
pipe.add(.{ "SET", "b", 2 })
let replies = pipe.exec() ! panic("%{E.message}")
```

#### add

Adds a command. Nothing is sent until `exec`.

#### clear

Throws away the commands that were added but not sent.

#### count

How many commands are waiting to be sent.

#### decr

Queues `DECR key`.

#### decr_by

Queues `DECRBY key amount`.

#### del

Queues `DEL key`.

#### exec

Sends every command and returns their replies in order.

A command that failed is an `error` value in the result rather than a thrown error.

#### exec_discard

Sends every command across cluster nodes and discards all replies.

#### exists

Queues `EXISTS key`.

#### expire

Queues `EXPIRE key seconds`.

#### get

Queues `GET key`.

#### hdel

Queues `HDEL key field`.

#### hget

Queues `HGET key field`.

#### hgetall

Queues `HGETALL key`.

#### hset

Queues `HSET key field value`.

#### incr

Queues `INCR key`.

#### incr_by

Queues `INCRBY key amount`.

#### lpop

Queues `LPOP key`.

#### lpush

Queues `LPUSH key value`.

#### pexpire

Queues `PEXPIRE key milliseconds`.

#### ping

Queues `PING`.

#### pttl

Queues `PTTL key`.

#### rpop

Queues `RPOP key`.

#### rpush

Queues `RPUSH key value`.

#### sadd

Queues `SADD key member`.

#### set

Queues `SET key value` with optional expiry and condition flags.

#### srem

Queues `SREM key member`.

#### ttl

Queues `TTL key`.

#### unlink

Queues `UNLINK key`.

#### zadd

Queues `ZADD key score member`.

#### zrem

Queues `ZREM key member`.

```js
// Everything needed to open a connection.
+ class Config {
    // Client name sent with `CLIENT SETNAME` during connection setup, or "" to skip.
    + client_name: String
    // The database to select, 0 being the default one.
    + db: uint
    // Host name or address of the server, or a Unix domain socket path starting with `/`.
    + host: String
    // Maximum size of a single bulk string reply in bytes. 0 removes the limit.
    + max_bulk_size: uint
    // Maximum nesting depth of a RESP reply before it is refused. 0 uses the default (64).
    + max_depth: uint
    // Maximum number of items in a single RESP array, set, map, or push. 0 removes the limit.
    + max_items: uint
    // Maximum length of a single RESP header/simple-string line in bytes. 0 removes the limit.
    + max_line_length: uint
    // Maximum number of queued out-of-band push messages kept before dropping the oldest. 0 removes the limit.
    + max_pushes: uint
    // The password, or "" for a server without one.
    + password: String
    // Port of the server.
    + port: u32
    // The protocol to speak: 2 or 3.
    + protocol: uint
    // Default socket read timeout after connecting, in milliseconds. 0 waits forever.
    + read_timeout_ms: uint
    // How long connecting and the initial handshake may take, in milliseconds.
    + timeout_ms: uint
    // TLS settings, or null for a connection without TLS.
    + tls: ?TlsOptions
    // Path to a Unix domain socket, or "" to connect over TCP using `host` and `port`.
    + unix_socket: String
    // The ACL user name, or "" to log in with the password alone.
    + username: String
    // Default socket write timeout after connecting, in milliseconds. 0 waits forever.
    + write_timeout_ms: uint
}
```

### Config

Everything needed to open a connection.

`connect` builds one of these; `connect_with` and `Pool` take one, so that a pool can open
further connections later. It holds the password for that reason, so keep it out of logs.

#### client_name

Client name sent with `CLIENT SETNAME` during connection setup, or "" to skip.

#### db

The database to select, 0 being the default one.

#### host

Host name or address of the server, or a Unix domain socket path starting with `/`.

#### max_bulk_size

Maximum size of a single bulk string reply in bytes. 0 removes the limit.

#### max_depth

Maximum nesting depth of a RESP reply before it is refused. 0 uses the default (64).

#### max_items

Maximum number of items in a single RESP array, set, map, or push. 0 removes the limit.

#### max_line_length

Maximum length of a single RESP header/simple-string line in bytes. 0 removes the limit.

#### max_pushes

Maximum number of queued out-of-band push messages kept before dropping the oldest. 0 removes the limit.

#### password

The password, or "" for a server without one.

#### port

Port of the server.

#### protocol

The protocol to speak: 2 or 3.

#### read_timeout_ms

Default socket read timeout after connecting, in milliseconds. 0 waits forever.

#### timeout_ms

How long connecting and the initial handshake may take, in milliseconds.

#### tls

TLS settings, or null for a connection without TLS.

#### unix_socket

Path to a Unix domain socket, or "" to connect over TCP using `host` and `port`.

#### username

The ACL user name, or "" to log in with the password alone.

#### write_timeout_ms

Default socket write timeout after connecting, in milliseconds. 0 waits forever.

```js
// A connection to one server.
+ class Connection is Client {
    // Whether `close` was called, or the server closed the connection.
    ~+ closed: bool
    // The settings this connection was opened with.
    + config: Config
    // The database this connection selected.
    ~ db: uint
    // Prints every command and reply when true.
    + debug: bool
    // Whether a `MULTI` transaction is currently open on this connection.
    ~+ in_transaction: bool
    // The protocol version in use: 2 or 3.
    ~ protocol: uint
    // Whether the server refused a write with `READONLY`: it is a replica now, as a primary becomes one after a failover. A pool made with `Pool.from_sentinel` drops it.
    ~+ saw_readonly: bool
    // Server properties reported by `HELLO`, such as `version` and `role`. Empty on RESP2.
    ~ server_info: Map[String]
    // How many channels, patterns, and sharded channels this connection is subscribed to.
    ~+ subscriptions: uint
    // Whether the connection stream may be out of sync after a timeout, protocol error, or partial write.
    ~+ tainted: bool
    // Whether the connection runs over TLS.
    ~ tls_active: bool
    // Whether `CLIENT TRACKING` is currently enabled on this connection.
    ~+ tracking: bool

    // Returns the active ACL rules (`ACL LIST`).
    + fn acl_list() Array[String] !Error
    // Returns the configured ACL usernames (`ACL USERS`).
    + fn acl_users() Array[String] !Error
    // Returns the username of the current connection (`ACL WHOAMI`).
    + fn acl_whoami() String !Error
    // Appends to a key and returns the new length.
    + fn append(key: String, value: String) uint !Error
    // Counts the number of set bits (population counting) in a string.
    + fn bitcount(key: String, start: int (0), end: int (-1), by_bit: bool (false)) uint !Error
    // Performs a bitwise operation (`"AND"`, `"OR"`, `"XOR"`, or `"NOT"`) between `keys` and stores the result in `destination`, returning the byte length of the stored string.
    + fn bitop(operation: String, destination: String, keys: Array[String]) uint !Error
    // Returns the position of the first bit set to `bit` in a string, or -1 if not found.
    + fn bitpos(key: String, bit: bool, start: int (0), end: ?int (null), by_bit: bool (false)) int !Error
    // Blocking variant of `lmove`. Waits up to `timeout_seconds` (0 waits forever) for an element to become available in `source`. Needs Redis 6.2 or newer.
    + fn blmove(source: String, destination: String, from_left: bool (true), to_left: bool (true), timeout_seconds: float (0)) ?String !Error
    // Waits for a value at the head of a list and takes it off.
    + fn blpop(key: String, timeout_seconds: uint (0)) ?String !Error
    // Waits for a value at the head of any of `keys`, in the order given.
    + fn blpop_many(keys: Array[String], timeout_seconds: uint (0)) ?Array[String] !Error
    // Waits for a value at the tail of a list and takes it off.
    + fn brpop(key: String, timeout_seconds: uint (0)) ?String !Error
    // Waits for a value at the tail of any of `keys`, in the order given.
    + fn brpop_many(keys: Array[String], timeout_seconds: uint (0)) ?Array[String] !Error
    // Blocking pop of the highest-scored member from the first non-empty sorted set in `keys`. Returns null when `timeout_seconds` elapses (0 waits forever).
    + fn bzpopmax(keys: Array[String], timeout_seconds: float (0)) ?PoppedMember !Error
    // Blocking pop of the lowest-scored member from the first non-empty sorted set in `keys`. Returns null when `timeout_seconds` elapses (0 waits forever).
    + fn bzpopmin(keys: Array[String], timeout_seconds: float (0)) ?PoppedMember !Error
    // Controls whether the next command is tracked when `OPTIN` or `OPTOUT` tracking is active (`CLIENT CACHING YES|NO`).
    + fn client_caching(yes: bool) void !Error
    // Returns the name of the current connection, or null if none is set (`CLIENT GETNAME`).
    + fn client_getname() ?String !Error
    // Returns the ID of the current connection (`CLIENT ID`).
    + fn client_id() uint !Error
    // Sets the name of the current connection (`CLIENT SETNAME`).
    + fn client_setname(name: String) void !Error
    // Disables server-assisted client-side caching (`CLIENT TRACKING OFF`).
    + fn client_tracking_off() void !Error
    // Enables server-assisted client-side caching (`CLIENT TRACKING ON`).
    + fn client_tracking_on(bcast: bool (false), prefixes: Array[String] (.{}), optin: bool (false), optout: bool (false), noloop: bool (false), redirect_id: uint (0)) void !Error
    // Closes the connection. Further commands throw `closed`.
    + fn close() void
    // Returns the configuration settings matching a glob pattern.
    + fn config_get(pattern: String) Map[String] !Error
    // Changes one configuration setting.
    + fn config_set(name: String, value: String) void !Error
    // Copies the value stored at `source` to `destination` and returns whether it was copied.
    + fn copy_key(source: String, destination: String, db: ?uint (null), replace: bool (false)) bool !Error
    // Returns how many keys the selected database holds.
    + fn dbsize() uint !Error
    // Takes 1 off a number held at a key and returns the result.
    + fn decr(key: String) int !Error
    // Takes `amount` off a number held at a key and returns the result.
    + fn decr_by(key: String, amount: int) int !Error
    // Removes a key and returns whether it existed.
    + fn del(key: String) bool !Error
    // Zero-copy `DEL` taking a byte slice key directly.
    + fn del_bytes(key: local &[u8]) bool !Error
    // Removes several keys and returns how many existed.
    + fn del_many(keys: Array[String]) uint !Error
    // Throws away the queued commands.
    + fn discard() void !Error
    // Serializes the value stored at `key` in a Redis-specific format, or returns null if missing.
    + fn dump(key: String) ?String !Error
    // Sends `ECHO message` and returns the echoed string.
    + fn echo(message: String) String !Error
    // Runs a Lua script on the server and returns its reply.
    + fn eval(source: String, keys: Array[String] (.{}), args: Array[String] (.{})) Value !Error
    // Read-only variant of `eval` (`EVAL_RO`, Redis 7.0+). May be routed to replicas on a cluster.
    + fn eval_ro(source: String, keys: Array[String] (.{}), args: Array[String] (.{})) Value !Error
    // Runs a script the server already has, by its SHA-1. Throws `server` with the code `NOSCRIPT` when it does not have it.
    + fn evalsha(sha: String, keys: Array[String] (.{}), args: Array[String] (.{})) Value !Error
    // Read-only variant of `evalsha` (`EVALSHA_RO`, Redis 7.0+). May be routed to replicas.
    + fn evalsha_ro(sha: String, keys: Array[String] (.{}), args: Array[String] (.{})) Value !Error
    // Runs the queued commands and returns their replies in order.
    + fn exec() ?Array[Value] !Error
    // Returns whether a key exists.
    + fn exists(key: String) bool !Error
    // Zero-copy `EXISTS` taking a byte slice key directly.
    + fn exists_bytes(key: local &[u8]) bool !Error
    // Returns how many of `keys` exist. A key present several times counts each time.
    + fn exists_many(keys: Array[String]) uint !Error
    // Gives a key a lifetime in seconds and returns whether it was set.
    + fn expire(key: String, seconds: uint, nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) bool !Error
    // Makes a key expire at a Unix time in seconds.
    + fn expire_at(key: String, unix_seconds: uint, nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) bool !Error
    // Returns the absolute Unix timestamp in seconds at which the key will expire, -1 if it has no expiration, or -2 if it does not exist. Needs Redis 7.0 or newer.
    + fn expire_time(key: String) int !Error
    // Invokes a loaded Redis Function (`FCALL`, Redis 7.0+).
    + fn fcall(function_name: String, keys: Array[String] (.{}), args: Array[String] (.{})) Value !Error
    // Read-only variant of `fcall` (`FCALL_RO`, Redis 7.0+). May be routed to replicas.
    + fn fcall_ro(function_name: String, keys: Array[String] (.{}), args: Array[String] (.{})) Value !Error
    // Removes every key of every database. Set `async_mode: true` to free memory in the background (`FLUSHALL ASYNC`).
    + fn flushall(async_mode: bool (false)) void !Error
    // Removes every key of the selected database. Set `async_mode: true` to free memory in the background (`FLUSHDB ASYNC`).
    + fn flushdb(async_mode: bool (false)) void !Error
    // Deletes a loaded Redis Functions library (`FUNCTION DELETE`, Redis 7.0+).
    + fn function_delete(library_name: String) void !Error
    // Deletes all loaded Redis Functions libraries (`FUNCTION FLUSH`, Redis 7.0+).
    + fn function_flush(async_mode: bool (false)) void !Error
    // Lists loaded Redis Functions libraries (`FUNCTION LIST`, Redis 7.0+).
    + fn function_list(library_name: String (""), with_code: bool (false)) Value !Error
    // Loads a Redis Functions library and returns its library name (`FUNCTION LOAD`, Redis 7.0+).
    + fn function_load(code: String, replace: bool (false)) String !Error
    // Adds a geospatial item (longitude, latitude, member) to `key` and returns whether it is new (or changed when `ch` is true).
    + fn geoadd(key: String, longitude: float, latitude: float, member: String, nx: bool (false), xx: bool (false), ch: bool (false)) bool !Error
    // Adds several geospatial items to `key` and returns how many were added (or changed with `ch`).
    + fn geoadd_many(key: String, members: Array[GeoMember], nx: bool (false), xx: bool (false), ch: bool (false)) uint !Error
    // Returns the distance between `member1` and `member2` in `unit` (`"m"`, `"km"`, `"ft"`, or `"mi"`), or null if either member is missing.
    + fn geodist(key: String, member1: String, member2: String, unit: String ("m")) ?float !Error
    // Returns standard 11-character Geohash strings for each member; missing members are null.
    + fn geohash(key: String, members: Array[String]) Array[?String] !Error
    // Returns the longitude and latitude of each member in `members`; missing members are null.
    + fn geopos(key: String, members: Array[String]) Array[?GeoPosition] !Error
    // Searches a geospatial index by radius or bounding box. Needs Redis 6.2 or newer.
    + fn geosearch(key: String, options: GeoSearchOptions) Array[GeoSearchResult] !Error
    // Searches `source` like `geosearch` and stores the results in `destination`, returning the number of stored elements. Needs Redis 6.2 or newer.
    + fn geosearchstore(destination: String, source: String, options: GeoSearchOptions, store_dist: bool (false)) uint !Error
    // Returns the value of a key, or null when it does not exist.
    + fn get(key: String) ?String !Error
    // Zero-copy `GET` taking a byte slice key and returning the reply bytes in a `ByteBuffer` without allocating an intermediate `Value`. Returns null when the key does not exist.
    + fn get_bytes(key: local &[u8]) ?ByteBuffer !Error
    // Fixed-buffer `GET`: reads the value of `key` directly into `out` with zero heap allocations.
    + fn get_in(key: local &[u8], out: local mut &[u8]) ?uint !Error
    // Buffer-reusing `GET`: appends the value of `key` directly into `out` without allocating an intermediate `Value` or `String`.
    + fn get_into(key: local &[u8], out: ByteBuffer) bool !Error
    // Streams the value of `key` directly from the socket into `out` in O(64KB) constant memory, without buffering the entire payload in RAM.
    + fn get_stream(key: local &[u8], out: Writer) ?uint !Error
    // Returns the bit value at `offset` in the string value stored at `key`.
    + fn getbit(key: String, offset: uint) bool !Error
    // Returns a key and deletes it. Needs Redis 6.2 or newer.
    + fn getdel(key: String) ?String !Error
    // Returns the value of a key and optionally updates or removes its expiration.
    + fn getex(key: String, expire_seconds: uint (0), expire_ms: uint (0), expire_at_seconds: uint (0), expire_at_ms: uint (0), persist: bool (false)) ?String !Error
    // Returns the substring of the string stored at `key` between `start` and `end` (inclusive).
    + fn getrange(key: String, start: int, end: int) String !Error
    // Sets a key and returns what it held before.
    + fn getset(key: String, value: String) ?String !Error
    // Removes one field of a hash and returns whether it existed.
    + fn hdel(key: String, field: String) bool !Error
    // Removes several fields of a hash and returns how many existed.
    + fn hdel_many(key: String, fields: Array[String]) uint !Error
    // Returns whether a hash has a field.
    + fn hexists(key: String, field: String) bool !Error
    // Sets a lifetime in seconds on specific hash `fields`. Returns per-field status codes (`1` set, `0` condition not met, `2` expired immediately, `-2` missing). Needs Redis 7.4+.
    + fn hexpire(key: String, seconds: uint, fields: Array[String], nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) Array[int] !Error
    // Sets an absolute Unix expiration timestamp in seconds on specific hash `fields`. Needs Redis 7.4+.
    + fn hexpire_at(key: String, unix_seconds: uint, fields: Array[String], nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) Array[int] !Error
    // Returns one field of a hash, or null when the field or the key does not exist.
    + fn hget(key: String, field: String) ?String !Error
    // Buffer-reusing `HGET`: appends the field value directly into `out` without allocating an intermediate `Value` or `String`. Returns false when missing.
    + fn hget_into(key: local &[u8], field: local &[u8], out: ByteBuffer) bool !Error
    // Returns every field of a hash with its value, or an empty map when the key does not exist.
    + fn hgetall(key: String) Map[String] !Error
    // Adds `amount` to a number held in a field and returns the result.
    + fn hincr_by(key: String, field: String, amount: int) int !Error
    // Adds a floating point `amount` to a number held in a field and returns the result.
    + fn hincr_by_float(key: String, field: String, amount: float) float !Error
    // Returns the field names of a hash.
    + fn hkeys(key: String) Array[String] !Error
    // Returns how many fields a hash has.
    + fn hlen(key: String) uint !Error
    // Returns the values of several fields; a field that does not exist becomes null.
    + fn hmget(key: String, fields: Array[String]) Array[?String] !Error
    // Removes the expiration from specific hash `fields` (`1` persisted, `-1` no expiry, `-2` missing). Needs Redis 7.4+.
    + fn hpersist(key: String, fields: Array[String]) Array[int] !Error
    // Sets a lifetime in milliseconds on specific hash `fields`. Needs Redis 7.4+.
    + fn hpexpire(key: String, milliseconds: uint, fields: Array[String], nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) Array[int] !Error
    // Sets an absolute Unix expiration timestamp in milliseconds on specific hash `fields`. Needs Redis 7.4+.
    + fn hpexpire_at(key: String, unix_ms: uint, fields: Array[String], nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) Array[int] !Error
    // Returns the remaining TTL in milliseconds for each field (`-1` no expiry, `-2` missing). Needs Redis 7.4+.
    + fn hpttl(key: String, fields: Array[String]) Array[int] !Error
    // Returns a random field name from a hash, or null when the key does not exist. Needs Redis 6.2+.
    + fn hrandfield(key: String) ?String !Error
    // Returns `count` random field names from a hash. A negative `count` may repeat fields. Needs Redis 6.2+.
    + fn hrandfields(key: String, count: int) Array[String] !Error
    // Returns `count` random fields with their values from a hash. Needs Redis 6.2+.
    + fn hrandfields_with_values(key: String, count: int) Array[HashField] !Error
    // Reads one page of a hash, as fields with their values.
    + fn hscan(key: String, cursor: uint (0), pattern: String (""), count: uint (0)) (uint, Map[String]) !Error
    // Walks every field and value of a hash, a page at a time.
    + fn hscan_iter(key: String, pattern: String (""), count: uint (0)) HashScanIterator
    // Sets one field of a hash and returns whether the field is new.
    + fn hset(key: String, field: String, value: String) bool !Error
    // Zero-copy `HSET` taking byte slices directly and returning whether the field is new.
    + fn hset_bytes(key: local &[u8], field: local &[u8], value: local &[u8]) bool !Error
    // Sets several fields of a hash and returns how many of them are new.
    + fn hset_many(key: String, values: Map[String]) uint !Error
    // Sets one field of a hash only when it does not exist yet.
    + fn hsetnx(key: String, field: String, value: String) bool !Error
    // Returns the string length of the value associated with `field` in a hash, or 0 if missing.
    + fn hstrlen(key: String, field: String) uint !Error
    // Returns the remaining TTL in seconds for each field (`-1` no expiry, `-2` missing). Needs Redis 7.4+.
    + fn httl(key: String, fields: Array[String]) Array[int] !Error
    // Returns the values of a hash.
    + fn hvals(key: String) Array[String] !Error
    // Adds 1 to a number held at a key and returns the result. A missing key counts as 0.
    + fn incr(key: String) int !Error
    // Adds `amount` to a number held at a key and returns the result.
    + fn incr_by(key: String, amount: int) int !Error
    // Adds a floating point `amount` to a number held at a key and returns the result.
    + fn incr_by_float(key: String, amount: float) float !Error
    // Returns the `INFO` fields of a section, or of the default sections when none is given.
    + fn info(section: String ("")) Map[String] !Error
    // Returns every key matching a glob pattern such as `user:*`.
    + fn keys(pattern: String ("*")) Array[String] !Error
    // Returns the value at an offset of a list, or null when the offset lies outside it.
    + fn lindex(key: String, index: int) ?String !Error
    // Inserts `element` before or after `pivot` in the list, returning the new length (or -1 if `pivot` was not found, 0 if the key does not exist).
    + fn linsert(key: String, before: bool, pivot: String, element: String) int !Error
    // Returns how many values a list holds.
    + fn llen(key: String) uint !Error
    // Atomically pops an element from `source` (`LEFT` when `from_left`, `RIGHT` otherwise) and pushes it to `destination` (`LEFT` when `to_left`, `RIGHT` otherwise).
    + fn lmove(source: String, destination: String, from_left: bool (true), to_left: bool (true)) ?String !Error
    // Takes the first value off a list, or null when it is empty.
    + fn lpop(key: String) ?String !Error
    // Takes up to `count` values off the head of a list. Needs Redis 6.2 or newer.
    + fn lpop_many(key: String, count: uint) Array[String] !Error
    // Returns the index of the first matching `element` in a list, or null when not found. Needs Redis 6.0.6 or newer.
    + fn lpos(key: String, element: String, rank: int (0), maxlen: uint (0)) ?uint !Error
    // Returns up to `count` matching indices of `element` in a list (0 returns all matches). Needs Redis 6.0.6 or newer.
    + fn lpos_many(key: String, element: String, count: uint (0), rank: int (0), maxlen: uint (0)) Array[uint] !Error
    // Adds a value at the head of a list and returns its new length.
    + fn lpush(key: String, value: String) uint !Error
    // Adds several values at the head of a list, the last one ending up first.
    + fn lpush_many(key: String, values: Array[String]) uint !Error
    // Adds a value at the head of a list only if the key already exists and holds a list.
    + fn lpushx(key: String, value: String) uint !Error
    // Returns the values of a list between two offsets. Negative offsets count from the end, so `lrange(key, 0, -1)` is the whole list.
    + fn lrange(key: String, start: int (0), stop: int (-1)) Array[String] !Error
    // Removes values equal to `value` and returns how many were removed.
    + fn lrem(key: String, value: String, count: int (0)) uint !Error
    // Writes the value at an offset of a list. Throws `server` when the offset lies outside it.
    + fn lset(key: String, index: int, value: String) void !Error
    // Keeps only the values between two offsets and removes the rest.
    + fn ltrim(key: String, start: int, stop: int) void !Error
    // Returns the number of bytes that a key and its value require in RAM, or null if missing.
    + fn memory_usage(key: String, samples: uint (0)) ?uint !Error
    // Returns the values of several keys at once; a key that does not exist becomes null.
    + fn mget(keys: Array[String]) Array[?String] !Error
    // Sets several keys at once.
    + fn mset(values: Map[String]) void !Error
    // Sets several keys at once only if none of them exist, returning whether they were written.
    + fn msetnx(values: Map[String]) bool !Error
    // Starts a transaction. Commands added with `queue` are kept by the server until `exec`.
    + fn multi() void !Error
    // Waits for the next `invalidate` push message (from `CLIENT TRACKING` on RESP3).
    + fn next_invalidation(timeout_ms: uint (0)) ?Invalidation !Error
    // Waits for the next message on the channels this connection is subscribed to.
    + fn next_message(timeout_ms: uint (0)) ?Message !Error
    // Waits for and returns the next raw RESP3 push (or pub/sub frame) without filtering.
    + fn next_push(timeout_ms: uint (0)) ?Value !Error
    // Removes the lifetime of a key, so that it stays until it is deleted.
    + fn persist(key: String) bool !Error
    // Gives a key a lifetime in milliseconds and returns whether it was set.
    + fn pexpire(key: String, milliseconds: uint, nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) bool !Error
    // Makes a key expire at a Unix time in milliseconds.
    + fn pexpire_at(key: String, unix_ms: uint, nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false)) bool !Error
    // Returns the absolute Unix timestamp in milliseconds at which the key will expire, -1 if it has no expiration, or -2 if it does not exist. Needs Redis 7.0 or newer.
    + fn pexpire_time(key: String) int !Error
    // Adds `elements` to the HyperLogLog stored at `key` and returns whether its internal cardinality estimate changed.
    + fn pfadd(key: String, elements: Array[String]) bool !Error
    // Returns the approximated cardinality of the union of the HyperLogLogs at `keys`.
    + fn pfcount(keys: Array[String]) uint !Error
    // Merges multiple HyperLogLog values into `destination`.
    + fn pfmerge(destination: String, sources: Array[String]) void !Error
    // Sends `PING` and returns whether the server answered.
    + fn ping() bool
    // Starts a pipeline on this connection.
    + fn pipeline() Pipeline
    // Drains and returns all queued `invalidate` push messages without blocking on the socket.
    + fn poll_invalidations() Array[Invalidation]
    // Subscribes to channels matching glob patterns such as `news.*`.
    + fn psubscribe(patterns: Array[String]) void !Error
    // Returns the milliseconds a key still has to live, -1 when it has no lifetime and -2 when it does not exist.
    + fn pttl(key: String) int !Error
    // Publishes a message and returns how many subscribers the server handed it to.
    + fn publish(channel: String, message: String) uint !Error
    // Lists currently active pub/sub channels matching `pattern` (`PUBSUB CHANNELS`).
    + fn pubsub_channels(pattern: String ("")) Array[String] !Error
    // Returns the number of unique active pattern subscriptions (`PUBSUB NUMPAT`).
    + fn pubsub_numpat() uint !Error
    // Returns the number of subscribers for each channel (`PUBSUB NUMSUB`).
    + fn pubsub_numsub(channels: Array[String]) Map[uint] !Error
    // Lists active sharded pub/sub channels matching `pattern` (`PUBSUB SHARDCHANNELS`, Redis 7.0+).
    + fn pubsub_shardchannels(pattern: String ("")) Array[String] !Error
    // Returns the number of subscribers for each sharded channel (`PUBSUB SHARDNUMSUB`, Redis 7.0+).
    + fn pubsub_shardnumsub(channels: Array[String]) Map[uint] !Error
    // Unsubscribes from patterns, or from every pattern when none are given.
    + fn punsubscribe(patterns: Array[String] (.{})) void !Error
    // Adds a command to the open transaction.
    + fn queue(args: Array[String]) void !Error
    // Zero-copy variant of `queue` taking byte slices directly.
    + fn queue_bytes(args: local &[local &[u8]]) void !Error
    // Returns a random key, or null when the database is empty.
    + fn random_key() ?String !Error
    // Renames a key. Throws `server` when the key does not exist.
    + fn rename(key: String, to: String) void !Error
    // Renames a key when the new name is free, and returns whether it was renamed.
    + fn rename_nx(key: String, to: String) bool !Error
    // Creates a key from a `dump`-serialized value with a TTL in milliseconds (0 for no expiry).
    + fn restore(key: String, ttl_ms: uint, serialized: String, replace: bool (false), abs_ttl: bool (false), idle_time: uint (0), freq: uint (0)) void !Error
    // Returns the replication role of the server (`ROLE`).
    + fn role() Value !Error
    // Takes the last value off a list, or null when it is empty.
    + fn rpop(key: String) ?String !Error
    // Takes up to `count` values off the tail of a list. Needs Redis 6.2 or newer.
    + fn rpop_many(key: String, count: uint) Array[String] !Error
    // Takes the last value off one list and puts it at the head of another.
    + fn rpoplpush(key: String, to: String) ?String !Error
    // Adds a value at the tail of a list and returns its new length.
    + fn rpush(key: String, value: String) uint !Error
    // Adds several values at the tail of a list, in order.
    + fn rpush_many(key: String, values: Array[String]) uint !Error
    // Adds a value at the tail of a list only if the key already exists and holds a list.
    + fn rpushx(key: String, value: String) uint !Error
    // Runs one command and returns its reply, for commands this package has no method for.
    + fn run(args: Array[String]) Value !Error
    // Runs a command given as byte slices, avoiding `Array[String]` and `String` allocations for arguments. An error reply throws `server`.
    + fn run_bytes(args: local &[local &[u8]]) Value !Error
    // The same as `run_bytes`, but an error reply is returned as a `Value` of type `error` instead of thrown.
    + fn run_bytes_raw(args: local &[local &[u8]]) Value !Error
    // The same as `run`, but an error reply is returned as a `Value` of type `error` instead of thrown.
    + fn run_raw(args: Array[String]) Value !Error
    // Adds a member to a set and returns whether it is new.
    + fn sadd(key: String, member: String) bool !Error
    // Adds several members to a set and returns how many are new.
    + fn sadd_many(key: String, members: Array[String]) uint !Error
    // Reads one page of the keyspace.
    + fn scan(cursor: uint (0), pattern: String (""), count: uint (0)) (uint, Array[String]) !Error
    // Walks every key of the database, a page at a time.
    + fn scan_iter(pattern: String (""), count: uint (0)) ScanIterator
    // Returns how many members a set has.
    + fn scard(key: String) uint !Error
    // Returns whether the server has a script with this SHA-1.
    + fn script_exists(sha: String) bool !Error
    // Returns whether the server has each script in `shas`, in order.
    + fn script_exists_many(shas: Array[String]) Array[bool] !Error
    // Removes all scripts from the server script cache (`SCRIPT FLUSH`).
    + fn script_flush(async_mode: bool (false)) void !Error
    // Stores a script on the server and returns its SHA-1.
    + fn script_load(source: String) String !Error
    // Returns the members of the first key that the other keys do not hold.
    + fn sdiff(keys: Array[String]) Array[String] !Error
    // Stores the difference of `keys` in `to` and returns how many members there are.
    + fn sdiffstore(to: String, keys: Array[String]) uint !Error
    // Selects another database.
    + fn select(db: uint) void !Error
    // Returns the server version, such as `7.2.4`.
    + fn server_version() String !Error
    // Sets the value of a key and returns whether it was written.
    + fn set(key: String, value: String, expire_seconds: uint (0), expire_ms: uint (0), if_not_exists: bool (false), if_exists: bool (false), keep_ttl: bool (false)) bool !Error
    // Zero-copy `SET` taking byte slices directly, avoiding argument allocations and intermediate `Value` parsing.
    + fn set_bytes(key: local &[u8], value: local &[u8], expire_seconds: uint (0), expire_ms: uint (0), if_not_exists: bool (false), if_exists: bool (false), keep_ttl: bool (false)) bool !Error
    // Sets `key` to `value` and returns its previous value (`SET ... GET`), or null if it did not exist. Needs Redis 6.2 or newer.
    + fn set_get(key: String, value: String, expire_seconds: uint (0), expire_ms: uint (0), if_not_exists: bool (false), if_exists: bool (false), keep_ttl: bool (false)) ?String !Error
    // Sets `key` to `value` with full `SET` options (`EX`, `PX`, `EXAT`, `PXAT`, `NX`, `XX`, `KEEPTTL`, `GET`).
    + fn set_options(key: String, value: String, options: SetOptions) Value !Error
    // Streams exactly `length` bytes from `reader` directly to the server as the value of `key` in O(64KB) constant memory.
    + fn set_stream(key: local &[u8], reader: Reader, length: uint, expire_seconds: uint (0), expire_ms: uint (0), if_not_exists: bool (false), if_exists: bool (false), keep_ttl: bool (false)) bool !Error
    // Sets the socket read and write timeouts in milliseconds; 0 waits forever (the default).
    + fn set_timeouts(read_timeout_ms: uint, write_timeout_ms: uint) void
    // Sets or clears the bit at `offset` in the string value stored at `key`, returning the original bit value.
    + fn setbit(key: String, offset: uint, value: bool) bool !Error
    // Sets a key with a lifetime in seconds.
    + fn setex(key: String, value: String, seconds: uint) void !Error
    // Sets a key only when it does not exist yet, and returns whether it was written.
    + fn setnx(key: String, value: String) bool !Error
    // Overwrites part of the string stored at `key` starting at `offset` and returns the new byte length of the string.
    + fn setrange(key: String, offset: uint, value: String) uint !Error
    // Returns the members that every one of `keys` holds.
    + fn sinter(keys: Array[String]) Array[String] !Error
    // Returns the cardinality of the intersection of `keys`, optionally stopping at `limit` (0 is unlimited). Needs Redis 7.0 or newer.
    + fn sintercard(keys: Array[String], limit: uint (0)) uint !Error
    // Stores the members that every one of `keys` holds in `to` and returns how many there are.
    + fn sinterstore(to: String, keys: Array[String]) uint !Error
    // Returns whether a set holds a member.
    + fn sismember(key: String, member: String) bool !Error
    // Returns every member of a set, in no particular order.
    + fn smembers(key: String) Array[String] !Error
    // Returns whether each of `members` is in the set, in the same order. Needs Redis 6.2 or newer.
    + fn smismember(key: String, members: Array[String]) Array[bool] !Error
    // Moves a member from one set to another and returns whether it was there.
    + fn smove(key: String, to: String, member: String) bool !Error
    // Takes a random member off a set, or null when it is empty.
    + fn spop(key: String) ?String !Error
    // Takes up to `count` random members off a set.
    + fn spop_many(key: String, count: uint) Array[String] !Error
    // Publishes a message to a sharded channel and returns how many subscribers received it.
    + fn spublish(channel: String, message: String) uint !Error
    // Returns a random member without removing it, or null when the set is empty.
    + fn srandmember(key: String) ?String !Error
    // Returns `count` random members without removing them. A negative `count` may return the same member several times.
    + fn srandmembers(key: String, count: int) Array[String] !Error
    // Removes a member from a set and returns whether it was there.
    + fn srem(key: String, member: String) bool !Error
    // Removes several members from a set and returns how many were there.
    + fn srem_many(key: String, members: Array[String]) uint !Error
    // Reads one page of a set.
    + fn sscan(key: String, cursor: uint (0), pattern: String (""), count: uint (0)) (uint, Array[String]) !Error
    // Walks every member of a set, a page at a time.
    + fn sscan_iter(key: String, pattern: String (""), count: uint (0)) ScanIterator
    // Subscribes to sharded channels. Needs Redis 7.0 or newer.
    + fn ssubscribe(channels: Array[String]) void !Error
    // Returns the length of the value of a key, or 0 when it does not exist.
    + fn strlen(key: String) uint !Error
    // Subscribes to channels. Read what arrives with `next_message`.
    + fn subscribe(channels: Array[String]) void !Error
    // Returns the members of all of `keys` together.
    + fn sunion(keys: Array[String]) Array[String] !Error
    // Stores the members of all of `keys` in `to` and returns how many there are.
    + fn sunionstore(to: String, keys: Array[String]) uint !Error
    // Unsubscribes from sharded channels, or from every sharded channel when none are given. Needs Redis 7.0 or newer.
    + fn sunsubscribe(channels: Array[String] (.{})) void !Error
    // Returns the Unix time of the server in seconds.
    + fn time() uint !Error
    // Alters the last access time of a key and returns whether it existed.
    + fn touch(key: String) bool !Error
    // Alters the last access time of several keys and returns how many existed.
    + fn touch_many(keys: Array[String]) uint !Error
    // Runs `action` inside a `MULTI`/`EXEC` transaction, automatically calling `discard` if `action` throws an error.
    + fn transaction(action: local fn(Connection)(!Error)) ?Array[Value] !Error
    // Returns the seconds a key still has to live, -1 when it has no lifetime and -2 when it does not exist.
    + fn ttl(key: String) int !Error
    // Returns the type of a key: `string`, `list`, `set`, `zset`, `hash`, `stream`, or `none` when it does not exist.
    + fn type_of(key: String) String !Error
    // Removes a key asynchronously in the background and returns whether it existed.
    + fn unlink(key: String) bool !Error
    // Removes several keys asynchronously in the background and returns how many existed.
    + fn unlink_many(keys: Array[String]) uint !Error
    // Unsubscribes from channels, or from every channel when none are given.
    + fn unsubscribe(channels: Array[String] (.{})) void !Error
    // Stops watching every watched key.
    + fn unwatch() void !Error
    // Blocks until all previous write commands are acknowledged by at least `num_replicas` replicas, or `timeout_ms` elapses (0 waits forever). Returns the number of replicas reached.
    + fn wait_replicas(num_replicas: uint, timeout_ms: uint) uint !Error
    // Watches keys for the next transaction: when any of them changes before `exec`, the transaction does not run and `exec` returns null.
    + fn watch(keys: Array[String]) void !Error
    // Optimistic-locking transaction helper: watches `keys`, runs `action`, and retries up to `max_retries` times whenever `action` returns null (indicating a watched key changed and `EXEC` was aborted).
    + fn watch_transaction(keys: Array[String], action: local fn(Connection)(?Array[Value] !Error), max_retries: uint (16)) Array[Value] !Error
    // Acknowledges entries, so that the group stops counting them as pending.
    + fn xack(key: String, group: String, ids: Array[String]) uint !Error
    // Adds an entry to a stream and returns its id.
    + fn xadd(key: String, fields: Map[String], id: String ("*"), maxlen: uint (0), approximate: bool (true), nomkstream: bool (false)) String !Error
    // Scans the PEL starting at `start` and transfers ownership of entries idle for at least `min_idle_ms` to `consumer`. Needs Redis 6.2 or newer.
    + fn xautoclaim(key: String, group: String, consumer: String, min_idle_ms: uint, start: String ("0-0"), count: uint (0), just_id: bool (false)) AutoClaimResult !Error
    // Takes pending entries over for another consumer, when the one that holds them has not acknowledged them for `min_idle_ms`.
    + fn xclaim(key: String, group: String, consumer: String, min_idle_ms: uint, ids: Array[String]) Array[StreamEntry] !Error
    // Removes an entry and returns whether it was there.
    + fn xdel(key: String, id: String) bool !Error
    // Removes several entries from a stream and returns how many existed.
    + fn xdel_many(key: String, ids: Array[String]) uint !Error
    // Creates a consumer group on a stream.
    + fn xgroup_create(key: String, group: String, id: String ("$"), create_stream: bool (true)) bool !Error
    // Creates a consumer in a consumer group without reading, returning whether it was newly created (`XGROUP CREATECONSUMER`, Redis 6.2+).
    + fn xgroup_createconsumer(key: String, group: String, consumer: String) bool !Error
    // Removes a consumer from a consumer group and returns how many pending entries it held.
    + fn xgroup_delconsumer(key: String, group: String, consumer: String) uint !Error
    // Removes a consumer group and returns whether it was there.
    + fn xgroup_destroy(key: String, group: String) bool !Error
    // Sets the last delivered ID of a consumer group (`XGROUP SETID`).
    + fn xgroup_setid(key: String, group: String, id: String) void !Error
    // Returns information about all consumers in a consumer group (`XINFO CONSUMERS`).
    + fn xinfo_consumers(key: String, group: String) Array[Map[Value]] !Error
    // Returns information about all consumer groups of a stream (`XINFO GROUPS`).
    + fn xinfo_groups(key: String) Array[Map[Value]] !Error
    // Returns information about a stream (`XINFO STREAM`).
    + fn xinfo_stream(key: String) Map[Value] !Error
    // Returns how many entries a stream holds.
    + fn xlen(key: String) uint !Error
    // Returns what a group still owes: how many entries are pending, and who holds them.
    + fn xpending(key: String, group: String) PendingSummary !Error
    // Returns detailed pending entries in `[start, end]` for a consumer group, up to `count`.
    + fn xpending_range(key: String, group: String, start: String ("-"), end: String ("+"), count: uint (10), consumer: String (""), min_idle_ms: uint (0)) Array[PendingEntry] !Error
    // Returns the entries between two ids, oldest first.
    + fn xrange(key: String, start: String ("-"), end: String ("+"), count: uint (0)) Array[StreamEntry] !Error
    // Reads entries added after the ids given, from one or more streams.
    + fn xread(streams: Map[String], count: uint (0), block_ms: uint (0), block: bool (false)) Array[StreamEntries] !Error
    // Reads entries for one consumer of a group.
    + fn xreadgroup(group: String, consumer: String, streams: Map[String], count: uint (0), block_ms: uint (0), block: bool (false), no_ack: bool (false)) Array[StreamEntries] !Error
    // Returns the entries between two ids, newest first. `start` is the higher id here.
    + fn xrevrange(key: String, start: String ("+"), end: String ("-"), count: uint (0)) Array[StreamEntry] !Error
    // Trims a stream to `maxlen` entries and returns how many were removed.
    + fn xtrim(key: String, maxlen: uint, approximate: bool (true), limit: uint (0)) uint !Error
    // Trims entries with IDs lower than `min_id` and returns how many were removed.
    + fn xtrim_minid(key: String, min_id: String, approximate: bool (true), limit: uint (0)) uint !Error
    // Adds a member to a sorted set, or changes its score, and returns whether it was added (or changed when `ch` is true).
    + fn zadd(key: String, score: float, member: String, nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false), ch: bool (false)) bool !Error
    // Adds several members with their scores and returns how many were added (or changed with `ch`).
    + fn zadd_many(key: String, members: Map[float], nx: bool (false), xx: bool (false), gt: bool (false), lt: bool (false), ch: bool (false)) uint !Error
    // Returns how many members a sorted set has.
    + fn zcard(key: String) uint !Error
    // Returns how many members have a score between `min` and `max`.
    + fn zcount(key: String, min: String ("-inf"), max: String ("+inf")) uint !Error
    // Returns the difference between the first sorted set and all successive sets. Needs Redis 6.2+.
    + fn zdiff(keys: Array[String]) Array[String] !Error
    // Stores the difference between the first sorted set and successive sets in `to`. Needs Redis 6.2+.
    + fn zdiffstore(to: String, keys: Array[String]) uint !Error
    // Adds `amount` to the score of a member and returns its new score.
    + fn zincr_by(key: String, amount: float, member: String) float !Error
    // Returns the intersection of `keys` without storing it. Needs Redis 6.2 or newer.
    + fn zinter(keys: Array[String], weights: Array[float] (.{}), aggregate: String ("")) Array[String] !Error
    // Computes the intersection of `keys`, stores it in `to`, and returns the resulting cardinality.
    + fn zinterstore(to: String, keys: Array[String], weights: Array[float] (.{}), aggregate: String ("")) uint !Error
    // Returns the number of members in lexicographical range `[min, max]`.
    + fn zlexcount(key: String, min: String ("-"), max: String ("+")) uint !Error
    // Returns the scores of several members; a missing member becomes null. Needs Redis 6.2 or newer.
    + fn zmscore(key: String, members: Array[String]) Array[?float] !Error
    // Takes the member with the highest score off the set, or null when it is empty.
    + fn zpopmax(key: String) ?ScoredMember !Error
    // Takes up to `count` members with the highest scores off the set.
    + fn zpopmax_many(key: String, count: uint) Array[ScoredMember] !Error
    // Takes the member with the lowest score off the set, or null when it is empty.
    + fn zpopmin(key: String) ?ScoredMember !Error
    // Takes up to `count` members with the lowest scores off the set.
    + fn zpopmin_many(key: String, count: uint) Array[ScoredMember] !Error
    // Returns a random member from a sorted set, or null when empty. Needs Redis 6.2+.
    + fn zrandmember(key: String) ?String !Error
    // Returns `count` random members from a sorted set. A negative `count` may repeat members. Needs Redis 6.2+.
    + fn zrandmembers(key: String, count: int) Array[String] !Error
    // Returns `count` random members with their scores from a sorted set. Needs Redis 6.2+.
    + fn zrandmembers_with_scores(key: String, count: int) Array[ScoredMember] !Error
    // Returns the members between two positions, lowest score first.
    + fn zrange(key: String, start: int (0), stop: int (-1), reverse: bool (false)) Array[String] !Error
    // Returns the members in lexicographical range `[min, max]` (when all elements share a score).
    + fn zrange_by_lex(key: String, min: String ("-"), max: String ("+"), offset: uint (0), count: uint (0), reverse: bool (false)) Array[String] !Error
    // Returns the members with a score between `min` and `max`.
    + fn zrange_by_score(key: String, min: String ("-inf"), max: String ("+inf"), offset: uint (0), count: uint (0), reverse: bool (false)) Array[String] !Error
    // The same as `zrange_by_score`, with the score of every member.
    + fn zrange_by_score_with_scores(key: String, min: String ("-inf"), max: String ("+inf"), offset: uint (0), count: uint (0), reverse: bool (false)) Array[ScoredMember] !Error
    // The same as `zrange`, with the score of every member.
    + fn zrange_with_scores(key: String, start: int (0), stop: int (-1), reverse: bool (false)) Array[ScoredMember] !Error
    // Stores the result of `ZRANGE` into `destination` and returns the number of stored elements.
    + fn zrangestore(destination: String, source: String, min: String, max: String, by_score: bool (false), by_lex: bool (false), reverse: bool (false), offset: uint (0), count: uint (0)) uint !Error
    // Returns the position of a member, counted from the lowest score, or null when it is not in the set.
    + fn zrank(key: String, member: String) ?uint !Error
    // Removes a member and returns whether it was there.
    + fn zrem(key: String, member: String) bool !Error
    // Removes the members in lexicographical range `[min, max]` and returns how many were removed.
    + fn zrem_by_lex(key: String, min: String, max: String) uint !Error
    // Removes the members between two positions and returns how many were removed.
    + fn zrem_by_rank(key: String, start: int, stop: int) uint !Error
    // Removes the members with a score between `min` and `max` and returns how many were removed.
    + fn zrem_by_score(key: String, min: String ("-inf"), max: String ("+inf")) uint !Error
    // Removes several members and returns how many were there.
    + fn zrem_many(key: String, members: Array[String]) uint !Error
    // Returns the position of a member, counted from the highest score.
    + fn zrevrank(key: String, member: String) ?uint !Error
    // Reads one page of a sorted set, as members with their scores.
    + fn zscan(key: String, cursor: uint (0), pattern: String (""), count: uint (0)) (uint, Array[ScoredMember]) !Error
    // Walks every member and score of a sorted set, a page at a time.
    + fn zscan_iter(key: String, pattern: String (""), count: uint (0)) ZsetScanIterator
    // Returns the score of a member, or null when it is not in the set.
    + fn zscore(key: String, member: String) ?float !Error
    // Returns the union of `keys` without storing it. Needs Redis 6.2 or newer.
    + fn zunion(keys: Array[String], weights: Array[float] (.{}), aggregate: String ("")) Array[String] !Error
    // Computes the union of `keys`, stores it in `to`, and returns the resulting cardinality.
    + fn zunionstore(to: String, keys: Array[String], weights: Array[float] (.{}), aggregate: String ("")) uint !Error
}
```

### Connection

A connection to one server.

A connection carries one command at a time, so it belongs to one coroutine or one thread.
Give every worker its own.

#### closed

Whether `close` was called, or the server closed the connection.

#### config

The settings this connection was opened with.

#### db

The database this connection selected.

#### debug

Prints every command and reply when true.

#### in_transaction

Whether a `MULTI` transaction is currently open on this connection.

#### protocol

The protocol version in use: 2 or 3.

#### saw_readonly

Whether the server refused a write with `READONLY`: it is a replica now, as a primary
becomes one after a failover. A pool made with `Pool.from_sentinel` drops it.

#### server_info

Server properties reported by `HELLO`, such as `version` and `role`. Empty on RESP2.

#### subscriptions

How many channels, patterns, and sharded channels this connection is subscribed to.

#### tainted

Whether the connection stream may be out of sync after a timeout, protocol error, or partial write.

#### tls_active

Whether the connection runs over TLS.

#### tracking

Whether `CLIENT TRACKING` is currently enabled on this connection.

#### acl_list

Returns the active ACL rules (`ACL LIST`).

#### acl_users

Returns the configured ACL usernames (`ACL USERS`).

#### acl_whoami

Returns the username of the current connection (`ACL WHOAMI`).

#### append

Appends to a key and returns the new length.

#### bitcount

Counts the number of set bits (population counting) in a string.

`start` and `end` default to the whole string. Setting `by_bit: true` interprets them as
bit offsets instead of byte offsets (Redis 7.0+).

#### bitop

Performs a bitwise operation (`"AND"`, `"OR"`, `"XOR"`, or `"NOT"`) between `keys` and
stores the result in `destination`, returning the byte length of the stored string.

#### bitpos

Returns the position of the first bit set to `bit` in a string, or -1 if not found.

Setting `by_bit: true` interprets `start` and `end` as bit offsets (Redis 7.0+).

#### blmove

Blocking variant of `lmove`. Waits up to `timeout_seconds` (0 waits forever) for an
element to become available in `source`. Needs Redis 6.2 or newer.

#### blpop

Waits for a value at the head of a list and takes it off.

Returns null when `timeout_seconds` passes without one; 0 waits forever. The wait happens
on the server, so the connection is busy until it ends.

#### blpop_many

Waits for a value at the head of any of `keys`, in the order given.

Returns the key it came from and the value, or null when `timeout_seconds` passes.

#### brpop

Waits for a value at the tail of a list and takes it off.

#### brpop_many

Waits for a value at the tail of any of `keys`, in the order given.

#### bzpopmax

Blocking pop of the highest-scored member from the first non-empty sorted set in `keys`.
Returns null when `timeout_seconds` elapses (0 waits forever).

#### bzpopmin

Blocking pop of the lowest-scored member from the first non-empty sorted set in `keys`.
Returns null when `timeout_seconds` elapses (0 waits forever).

#### client_caching

Controls whether the next command is tracked when `OPTIN` or `OPTOUT` tracking is active
(`CLIENT CACHING YES|NO`).

#### client_getname

Returns the name of the current connection, or null if none is set (`CLIENT GETNAME`).

#### client_id

Returns the ID of the current connection (`CLIENT ID`).

#### client_setname

Sets the name of the current connection (`CLIENT SETNAME`).

#### client_tracking_off

Disables server-assisted client-side caching (`CLIENT TRACKING OFF`).

#### client_tracking_on

Enables server-assisted client-side caching (`CLIENT TRACKING ON`).

On RESP3, invalidations arrive out-of-band and are read with `poll_invalidations` or
`next_invalidation`. For RESP2 (or redirected RESP3), pass another connection's `client_id`
in `redirect_id`.

#### close

Closes the connection. Further commands throw `closed`.

#### config_get

Returns the configuration settings matching a glob pattern.

#### config_set

Changes one configuration setting.

#### copy_key

Copies the value stored at `source` to `destination` and returns whether it was copied.

Optional `db` selects another destination database (standalone only). Needs Redis 6.2+.

#### dbsize

Returns how many keys the selected database holds.

#### decr

Takes 1 off a number held at a key and returns the result.

#### decr_by

Takes `amount` off a number held at a key and returns the result.

#### del

Removes a key and returns whether it existed.

#### del_bytes

Zero-copy `DEL` taking a byte slice key directly.

#### del_many

Removes several keys and returns how many existed.

#### discard

Throws away the queued commands.

#### dump

Serializes the value stored at `key` in a Redis-specific format, or returns null if missing.

#### echo

Sends `ECHO message` and returns the echoed string.

#### eval

Runs a Lua script on the server and returns its reply.

The keys the script touches belong in `keys`, where the script reads them as `KEYS[1]`
and further; everything else goes in `args`, which the script reads as `ARGV[1]`. Use a
`Script` to send the body only once.

#### eval_ro

Read-only variant of `eval` (`EVAL_RO`, Redis 7.0+). May be routed to replicas on a cluster.

#### evalsha

Runs a script the server already has, by its SHA-1. Throws `server` with the code
`NOSCRIPT` when it does not have it.

#### evalsha_ro

Read-only variant of `evalsha` (`EVALSHA_RO`, Redis 7.0+). May be routed to replicas.

#### exec

Runs the queued commands and returns their replies in order.

Returns null when a key watched with `watch` changed, which is how a transaction that
has to be retried is told apart from one that ran. A command that failed is an `error`
value in the result; the commands around it still ran, as Redis has no rollback.

#### exists

Returns whether a key exists.

#### exists_bytes

Zero-copy `EXISTS` taking a byte slice key directly.

#### exists_many

Returns how many of `keys` exist. A key present several times counts each time.

#### expire

Gives a key a lifetime in seconds and returns whether it was set.

Optional `nx`/`xx`/`gt`/`lt` condition flags need Redis 7.0 or newer.

#### expire_at

Makes a key expire at a Unix time in seconds.

Optional `nx`/`xx`/`gt`/`lt` condition flags need Redis 7.0 or newer.

#### expire_time

Returns the absolute Unix timestamp in seconds at which the key will expire, -1 if it has
no expiration, or -2 if it does not exist. Needs Redis 7.0 or newer.

#### fcall

Invokes a loaded Redis Function (`FCALL`, Redis 7.0+).

#### fcall_ro

Read-only variant of `fcall` (`FCALL_RO`, Redis 7.0+). May be routed to replicas.

#### flushall

Removes every key of every database. Set `async_mode: true` to free memory in the
background (`FLUSHALL ASYNC`).

#### flushdb

Removes every key of the selected database. Set `async_mode: true` to free memory in the
background (`FLUSHDB ASYNC`).

#### function_delete

Deletes a loaded Redis Functions library (`FUNCTION DELETE`, Redis 7.0+).

#### function_flush

Deletes all loaded Redis Functions libraries (`FUNCTION FLUSH`, Redis 7.0+).

#### function_list

Lists loaded Redis Functions libraries (`FUNCTION LIST`, Redis 7.0+).

#### function_load

Loads a Redis Functions library and returns its library name (`FUNCTION LOAD`, Redis 7.0+).

#### geoadd

Adds a geospatial item (longitude, latitude, member) to `key` and returns whether it is new
(or changed when `ch` is true).

#### geoadd_many

Adds several geospatial items to `key` and returns how many were added (or changed with `ch`).

#### geodist

Returns the distance between `member1` and `member2` in `unit` (`"m"`, `"km"`, `"ft"`,
or `"mi"`), or null if either member is missing.

#### geohash

Returns standard 11-character Geohash strings for each member; missing members are null.

#### geopos

Returns the longitude and latitude of each member in `members`; missing members are null.

#### geosearch

Searches a geospatial index by radius or bounding box. Needs Redis 6.2 or newer.

#### geosearchstore

Searches `source` like `geosearch` and stores the results in `destination`, returning the
number of stored elements. Needs Redis 6.2 or newer.

#### get

Returns the value of a key, or null when it does not exist.

#### get_bytes

Zero-copy `GET` taking a byte slice key and returning the reply bytes in a `ByteBuffer`
without allocating an intermediate `Value`. Returns null when the key does not exist.

#### get_in

Fixed-buffer `GET`: reads the value of `key` directly into `out` with zero heap
allocations.

Returns null when the key does not exist, or the number of bytes written to `out`.
Throws `type` if the reply is larger than `out.length` or is not a string; the remaining
reply bytes are drained so the connection stays synchronized.

#### get_into

Buffer-reusing `GET`: appends the value of `key` directly into `out` without allocating
an intermediate `Value` or `String`.

Returns true when the key existed and false when it was missing (leaving `out` untouched).

#### get_stream

Streams the value of `key` directly from the socket into `out` in O(64KB) constant memory,
without buffering the entire payload in RAM.

Returns null when the key does not exist, or the total number of bytes written to `out`.

#### getbit

Returns the bit value at `offset` in the string value stored at `key`.

#### getdel

Returns a key and deletes it. Needs Redis 6.2 or newer.

#### getex

Returns the value of a key and optionally updates or removes its expiration.

Needs Redis 6.2 or newer.

#### getrange

Returns the substring of the string stored at `key` between `start` and `end` (inclusive).

#### getset

Sets a key and returns what it held before.

#### hdel

Removes one field of a hash and returns whether it existed.

#### hdel_many

Removes several fields of a hash and returns how many existed.

#### hexists

Returns whether a hash has a field.

#### hexpire

Sets a lifetime in seconds on specific hash `fields`. Returns per-field status codes
(`1` set, `0` condition not met, `2` expired immediately, `-2` missing). Needs Redis 7.4+.

#### hexpire_at

Sets an absolute Unix expiration timestamp in seconds on specific hash `fields`. Needs Redis 7.4+.

#### hget

Returns one field of a hash, or null when the field or the key does not exist.

#### hget_into

Buffer-reusing `HGET`: appends the field value directly into `out` without allocating
an intermediate `Value` or `String`. Returns false when missing.

#### hgetall

Returns every field of a hash with its value, or an empty map when the key does not exist.

#### hincr_by

Adds `amount` to a number held in a field and returns the result.

#### hincr_by_float

Adds a floating point `amount` to a number held in a field and returns the result.

#### hkeys

Returns the field names of a hash.

#### hlen

Returns how many fields a hash has.

#### hmget

Returns the values of several fields; a field that does not exist becomes null.

#### hpersist

Removes the expiration from specific hash `fields` (`1` persisted, `-1` no expiry, `-2` missing).
Needs Redis 7.4+.

#### hpexpire

Sets a lifetime in milliseconds on specific hash `fields`. Needs Redis 7.4+.

#### hpexpire_at

Sets an absolute Unix expiration timestamp in milliseconds on specific hash `fields`. Needs Redis 7.4+.

#### hpttl

Returns the remaining TTL in milliseconds for each field (`-1` no expiry, `-2` missing). Needs Redis 7.4+.

#### hrandfield

Returns a random field name from a hash, or null when the key does not exist. Needs Redis 6.2+.

#### hrandfields

Returns `count` random field names from a hash. A negative `count` may repeat fields.
Needs Redis 6.2+.

#### hrandfields_with_values

Returns `count` random fields with their values from a hash. Needs Redis 6.2+.

#### hscan

Reads one page of a hash, as fields with their values.

#### hscan_iter

Walks every field and value of a hash, a page at a time.

#### hset

Sets one field of a hash and returns whether the field is new.

#### hset_bytes

Zero-copy `HSET` taking byte slices directly and returning whether the field is new.

#### hset_many

Sets several fields of a hash and returns how many of them are new.

#### hsetnx

Sets one field of a hash only when it does not exist yet.

#### hstrlen

Returns the string length of the value associated with `field` in a hash, or 0 if missing.

#### httl

Returns the remaining TTL in seconds for each field (`-1` no expiry, `-2` missing). Needs Redis 7.4+.

#### hvals

Returns the values of a hash.

#### incr

Adds 1 to a number held at a key and returns the result. A missing key counts as 0.

#### incr_by

Adds `amount` to a number held at a key and returns the result.

#### incr_by_float

Adds a floating point `amount` to a number held at a key and returns the result.

#### info

Returns the `INFO` fields of a section, or of the default sections when none is given.

The comment lines that separate the sections are left out.

#### keys

Returns every key matching a glob pattern such as `user:*`.

This walks the whole keyspace and blocks the server while it does; use `scan_iter` on a
database that is in use.

#### lindex

Returns the value at an offset of a list, or null when the offset lies outside it.

#### linsert

Inserts `element` before or after `pivot` in the list, returning the new length (or -1 if
`pivot` was not found, 0 if the key does not exist).

#### llen

Returns how many values a list holds.

#### lmove

Atomically pops an element from `source` (`LEFT` when `from_left`, `RIGHT` otherwise)
and pushes it to `destination` (`LEFT` when `to_left`, `RIGHT` otherwise).

Needs Redis 6.2 or newer. Returns null when `source` is empty.

#### lpop

Takes the first value off a list, or null when it is empty.

#### lpop_many

Takes up to `count` values off the head of a list. Needs Redis 6.2 or newer.

#### lpos

Returns the index of the first matching `element` in a list, or null when not found.
Needs Redis 6.0.6 or newer.

#### lpos_many

Returns up to `count` matching indices of `element` in a list (0 returns all matches).
Needs Redis 6.0.6 or newer.

#### lpush

Adds a value at the head of a list and returns its new length.

#### lpush_many

Adds several values at the head of a list, the last one ending up first.

#### lpushx

Adds a value at the head of a list only if the key already exists and holds a list.

#### lrange

Returns the values of a list between two offsets. Negative offsets count from the end, so
`lrange(key, 0, -1)` is the whole list.

#### lrem

Removes values equal to `value` and returns how many were removed.

`count` above 0 removes that many from the head, below 0 that many from the tail, and 0
removes every one of them.

#### lset

Writes the value at an offset of a list. Throws `server` when the offset lies outside it.

#### ltrim

Keeps only the values between two offsets and removes the rest.

#### memory_usage

Returns the number of bytes that a key and its value require in RAM, or null if missing.

#### mget

Returns the values of several keys at once; a key that does not exist becomes null.

#### mset

Sets several keys at once.

#### msetnx

Sets several keys at once only if none of them exist, returning whether they were written.

#### multi

Starts a transaction. Commands added with `queue` are kept by the server until `exec`.

#### next_invalidation

Waits for the next `invalidate` push message (from `CLIENT TRACKING` on RESP3).

Returns null when `timeout_ms` passes without one; 0 waits forever.

#### next_message

Waits for the next message on the channels this connection is subscribed to.

Returns null when `timeout_ms` passes without one; 0 waits forever. Subscription
confirmations are handled here and never returned, so `subscriptions` is up to date
after every call.

```valk
con.subscribe(.{ "jobs" }) ! panic("%{E.message}")
while true {
    let message = con.next_message(1000) ! break
    if !isset(message) : continue // nothing within a second
    println(message.channel + ": " + message.data)
}
```

#### next_push

Waits for and returns the next raw RESP3 push (or pub/sub frame) without filtering.

Returns null when `timeout_ms` passes without one; 0 waits forever.

#### persist

Removes the lifetime of a key, so that it stays until it is deleted.

#### pexpire

Gives a key a lifetime in milliseconds and returns whether it was set.

Optional `nx`/`xx`/`gt`/`lt` condition flags need Redis 7.0 or newer.

#### pexpire_at

Makes a key expire at a Unix time in milliseconds.

Optional `nx`/`xx`/`gt`/`lt` condition flags need Redis 7.0 or newer.

#### pexpire_time

Returns the absolute Unix timestamp in milliseconds at which the key will expire, -1 if it
has no expiration, or -2 if it does not exist. Needs Redis 7.0 or newer.

#### pfadd

Adds `elements` to the HyperLogLog stored at `key` and returns whether its internal
cardinality estimate changed.

#### pfcount

Returns the approximated cardinality of the union of the HyperLogLogs at `keys`.

#### pfmerge

Merges multiple HyperLogLog values into `destination`.

#### ping

Sends `PING` and returns whether the server answered.

Works both on normal connections and on subscribed RESP2/RESP3 connections.

#### pipeline

Starts a pipeline on this connection.

#### poll_invalidations

Drains and returns all queued `invalidate` push messages without blocking on the socket.

Non-invalidation pushes remain queued for `next_message` / `next_push`.

#### psubscribe

Subscribes to channels matching glob patterns such as `news.*`.

#### pttl

Returns the milliseconds a key still has to live, -1 when it has no lifetime and -2 when
it does not exist.

#### publish

Publishes a message and returns how many subscribers the server handed it to.

On a cluster, the message reaches the subscribers of every node, and the count is that
of the node it was sent to.

#### pubsub_channels

Lists currently active pub/sub channels matching `pattern` (`PUBSUB CHANNELS`).

#### pubsub_numpat

Returns the number of unique active pattern subscriptions (`PUBSUB NUMPAT`).

#### pubsub_numsub

Returns the number of subscribers for each channel (`PUBSUB NUMSUB`).

#### pubsub_shardchannels

Lists active sharded pub/sub channels matching `pattern` (`PUBSUB SHARDCHANNELS`, Redis 7.0+).

#### pubsub_shardnumsub

Returns the number of subscribers for each sharded channel (`PUBSUB SHARDNUMSUB`, Redis 7.0+).

#### punsubscribe

Unsubscribes from patterns, or from every pattern when none are given.

#### queue

Adds a command to the open transaction.

The server answers `QUEUED` and runs nothing yet. A command it refuses outright, such as
one with the wrong number of arguments, throws here and makes the whole `exec` fail.

#### queue_bytes

Zero-copy variant of `queue` taking byte slices directly.

#### random_key

Returns a random key, or null when the database is empty.

#### rename

Renames a key. Throws `server` when the key does not exist.

#### rename_nx

Renames a key when the new name is free, and returns whether it was renamed.

#### restore

Creates a key from a `dump`-serialized value with a TTL in milliseconds (0 for no expiry).

#### role

Returns the replication role of the server (`ROLE`).

#### rpop

Takes the last value off a list, or null when it is empty.

#### rpop_many

Takes up to `count` values off the tail of a list. Needs Redis 6.2 or newer.

#### rpoplpush

Takes the last value off one list and puts it at the head of another.

#### rpush

Adds a value at the tail of a list and returns its new length.

#### rpush_many

Adds several values at the tail of a list, in order.

#### rpushx

Adds a value at the tail of a list only if the key already exists and holds a list.

#### run

Runs one command and returns its reply, for commands this package has no method for.

The first item is the command name, the rest are its arguments; numbers convert to text
on their own. An error reply throws `server`.

```valk
con.run(.{ "SET", "visits", 1, "EX", 60 }) ! panic("%{E.message}")
let visits = con.run(.{ "GET", "visits" }) ! panic("%{E.message}")
println(visits.to_int())
```

#### run_bytes

Runs a command given as byte slices, avoiding `Array[String]` and `String` allocations
for arguments. An error reply throws `server`.

#### run_bytes_raw

The same as `run_bytes`, but an error reply is returned as a `Value` of type `error`
instead of thrown.

#### run_raw

The same as `run`, but an error reply is returned as a `Value` of type `error` instead
of thrown.

#### sadd

Adds a member to a set and returns whether it is new.

#### sadd_many

Adds several members to a set and returns how many are new.

#### scan

Reads one page of the keyspace.

Returns the cursor for the next page and the keys of this one. Start at cursor 0 and
stop when the returned cursor is 0 again. A page may be empty while more pages follow,
and a key may show up twice, so `scan_iter` is usually the easier way.

#### scan_iter

Walks every key of the database, a page at a time.

Unlike `keys`, this never blocks the server for long. A key that exists the whole time is
returned at least once; one that is added or removed while the walk runs may or may not
show up.

```valk
let keys = con.scan_iter("session:*")
while true {
    let key = keys.next() ! panic("%{E.message}")
    if !isset(key) : break
    println(key)
}
```

#### scard

Returns how many members a set has.

#### script_exists

Returns whether the server has a script with this SHA-1.

#### script_exists_many

Returns whether the server has each script in `shas`, in order.

#### script_flush

Removes all scripts from the server script cache (`SCRIPT FLUSH`).

#### script_load

Stores a script on the server and returns its SHA-1.

#### sdiff

Returns the members of the first key that the other keys do not hold.

#### sdiffstore

Stores the difference of `keys` in `to` and returns how many members there are.

#### select

Selects another database.

#### server_version

Returns the server version, such as `7.2.4`.

#### set

Sets the value of a key and returns whether it was written.

`expire_seconds` or `expire_ms` give the key a lifetime, `if_not_exists` only writes a
new key and `if_exists` only an existing one, so that either can return false.
`keep_ttl` keeps the lifetime the key already had.

#### set_bytes

Zero-copy `SET` taking byte slices directly, avoiding argument allocations and
intermediate `Value` parsing.

#### set_get

Sets `key` to `value` and returns its previous value (`SET ... GET`), or null if it did
not exist. Needs Redis 6.2 or newer.

#### set_options

Sets `key` to `value` with full `SET` options (`EX`, `PX`, `EXAT`, `PXAT`, `NX`, `XX`,
`KEEPTTL`, `GET`).

Returns the server reply (`"OK"` or null normally, or the previous value when `options.get`
is true).

#### set_stream

Streams exactly `length` bytes from `reader` directly to the server as the value of `key`
in O(64KB) constant memory.

If `reader` ends early or fails after bytes have been sent, the connection is marked
tainted and closed so no partial RESP frame can corrupt subsequent commands.

#### set_timeouts

Sets the socket read and write timeouts in milliseconds; 0 waits forever (the default).

A read that runs out of time throws `timeout` and marks the connection `tainted`, so it
must be closed (and a `Pool` will close it on `put`). Blocking commands take their own
timeout instead.

#### setbit

Sets or clears the bit at `offset` in the string value stored at `key`, returning the
original bit value.

#### setex

Sets a key with a lifetime in seconds.

#### setnx

Sets a key only when it does not exist yet, and returns whether it was written.

#### setrange

Overwrites part of the string stored at `key` starting at `offset` and returns the new
byte length of the string.

#### sinter

Returns the members that every one of `keys` holds.

#### sintercard

Returns the cardinality of the intersection of `keys`, optionally stopping at `limit`
(0 is unlimited). Needs Redis 7.0 or newer.

#### sinterstore

Stores the members that every one of `keys` holds in `to` and returns how many there are.

#### sismember

Returns whether a set holds a member.

#### smembers

Returns every member of a set, in no particular order.

#### smismember

Returns whether each of `members` is in the set, in the same order. Needs Redis 6.2 or newer.

#### smove

Moves a member from one set to another and returns whether it was there.

#### spop

Takes a random member off a set, or null when it is empty.

#### spop_many

Takes up to `count` random members off a set.

#### spublish

Publishes a message to a sharded channel and returns how many subscribers received it.

Needs Redis 7.0 or newer. On a cluster, the command is routed to the slot of `channel`.

#### srandmember

Returns a random member without removing it, or null when the set is empty.

#### srandmembers

Returns `count` random members without removing them. A negative `count` may return the
same member several times.

#### srem

Removes a member from a set and returns whether it was there.

#### srem_many

Removes several members from a set and returns how many were there.

#### sscan

Reads one page of a set.

#### sscan_iter

Walks every member of a set, a page at a time.

#### ssubscribe

Subscribes to sharded channels. Needs Redis 7.0 or newer.

#### strlen

Returns the length of the value of a key, or 0 when it does not exist.

#### subscribe

Subscribes to channels. Read what arrives with `next_message`.

A subscribed connection on RESP2 only accepts subscribe, unsubscribe and ping commands
until it has unsubscribed from everything, so a program that also runs other commands
needs a second connection for them. RESP3 has no such restriction.

#### sunion

Returns the members of all of `keys` together.

#### sunionstore

Stores the members of all of `keys` in `to` and returns how many there are.

#### sunsubscribe

Unsubscribes from sharded channels, or from every sharded channel when none are given.
Needs Redis 7.0 or newer.

#### time

Returns the Unix time of the server in seconds.

#### touch

Alters the last access time of a key and returns whether it existed.

#### touch_many

Alters the last access time of several keys and returns how many existed.

#### transaction

Runs `action` inside a `MULTI`/`EXEC` transaction, automatically calling `discard` if
`action` throws an error.

#### ttl

Returns the seconds a key still has to live, -1 when it has no lifetime and -2 when it
does not exist.

#### type_of

Returns the type of a key: `string`, `list`, `set`, `zset`, `hash`, `stream`, or `none`
when it does not exist.

#### unlink

Removes a key asynchronously in the background and returns whether it existed.

#### unlink_many

Removes several keys asynchronously in the background and returns how many existed.

#### unsubscribe

Unsubscribes from channels, or from every channel when none are given.

#### unwatch

Stops watching every watched key.

#### wait_replicas

Blocks until all previous write commands are acknowledged by at least `num_replicas`
replicas, or `timeout_ms` elapses (0 waits forever). Returns the number of replicas reached.

#### watch

Watches keys for the next transaction: when any of them changes before `exec`, the
transaction does not run and `exec` returns null.

#### watch_transaction

Optimistic-locking transaction helper: watches `keys`, runs `action`, and retries up to
`max_retries` times whenever `action` returns null (indicating a watched key changed and
`EXEC` was aborted).

Inside `action`, read the watched keys, then run `con.multi()`, `con.queue(...)`, and
return `con.exec() !>` (or `con.transaction(...) !>`). Any thrown error or early return
automatically cleans up open `MULTI`/`WATCH` state.

#### xack

Acknowledges entries, so that the group stops counting them as pending.

#### xadd

Adds an entry to a stream and returns its id.

`id` is `*` for an id from the clock, which is what a stream is normally used with, or an
id of your own. `maxlen` above 0 trims the stream to roughly that many entries, which is
how a stream is kept from growing without end; `approximate` false trims it exactly, at
a price. `nomkstream` avoids creating the stream when it does not exist yet (Redis 6.2+),
returning `""` if the key was missing.

#### xautoclaim

Scans the PEL starting at `start` and transfers ownership of entries idle for at least
`min_idle_ms` to `consumer`. Needs Redis 6.2 or newer.

#### xclaim

Takes pending entries over for another consumer, when the one that holds them has not
acknowledged them for `min_idle_ms`.

This is how the work of a consumer that died is picked up again.

#### xdel

Removes an entry and returns whether it was there.

#### xdel_many

Removes several entries from a stream and returns how many existed.

#### xgroup_create

Creates a consumer group on a stream.

`id` is where the group starts reading: `$` for entries added from now on, `0` for the
whole stream. `create_stream` creates the stream when it does not exist yet. Returns
false when the group was already there.

#### xgroup_createconsumer

Creates a consumer in a consumer group without reading, returning whether it was newly
created (`XGROUP CREATECONSUMER`, Redis 6.2+).

#### xgroup_delconsumer

Removes a consumer from a consumer group and returns how many pending entries it held.

#### xgroup_destroy

Removes a consumer group and returns whether it was there.

#### xgroup_setid

Sets the last delivered ID of a consumer group (`XGROUP SETID`).

#### xinfo_consumers

Returns information about all consumers in a consumer group (`XINFO CONSUMERS`).

#### xinfo_groups

Returns information about all consumer groups of a stream (`XINFO GROUPS`).

#### xinfo_stream

Returns information about a stream (`XINFO STREAM`).

#### xlen

Returns how many entries a stream holds.

#### xpending

Returns what a group still owes: how many entries are pending, and who holds them.

#### xpending_range

Returns detailed pending entries in `[start, end]` for a consumer group, up to `count`.

Optionally filter to one `consumer` or entries idle for at least `min_idle_ms` (Redis 6.2+).

#### xrange

Returns the entries between two ids, oldest first.

`-` and `+` are the lowest and highest possible id, so the default reads the whole
stream. An id with a `(` in front of it is not included.

#### xread

Reads entries added after the ids given, from one or more streams.

`streams` maps every stream to the last id that was read from it; `$` means everything
added from now on, which only makes sense together with `block_ms`. `block_ms` above 0
waits that long for an entry, and 0 in `block_ms` with `block` true waits forever.
Returns an empty array when nothing arrived or `streams` is empty.

```valk
let last = "$"
while true {
    let results = con.xread(.{ "events" => last }, 10, 2000) ! break
    each results as result {
        each result.entries as entry {
            println(entry.id + ": " + (entry.fields.get("type") ! ""))
            last = entry.id
        }
    }
}
```

#### xreadgroup

Reads entries for one consumer of a group.

`streams` maps every stream to `>` for entries no other consumer has been given, or to
an id to re-read what this consumer already holds and has not acknowledged. Every entry
handed out stays pending until `xack`, so that an entry whose consumer died can be
claimed by another with `xclaim` or `xautoclaim`.

#### xrevrange

Returns the entries between two ids, newest first. `start` is the higher id here.

#### xtrim

Trims a stream to `maxlen` entries and returns how many were removed.

`limit` caps the maximum number of entries evicted in a single call when `approximate` is
true (Redis 6.2+).

#### xtrim_minid

Trims entries with IDs lower than `min_id` and returns how many were removed.

Needs Redis 6.2 or newer.

#### zadd

Adds a member to a sorted set, or changes its score, and returns whether it was added
(or changed when `ch` is true).

Optional flags: `nx` (add only), `xx` (update only), `gt` (update if new > current, Redis 6.2+),
`lt` (update if new < current, Redis 6.2+), and `ch` (count changed elements as well as added).

#### zadd_many

Adds several members with their scores and returns how many were added (or changed with `ch`).

#### zcard

Returns how many members a sorted set has.

#### zcount

Returns how many members have a score between `min` and `max`.

The bounds are written as Redis writes them: a number, `-inf`, `+inf`, or a number with a
`(` in front of it for a bound that is not included.

#### zdiff

Returns the difference between the first sorted set and all successive sets. Needs Redis 6.2+.

#### zdiffstore

Stores the difference between the first sorted set and successive sets in `to`. Needs Redis 6.2+.

#### zincr_by

Adds `amount` to the score of a member and returns its new score.

#### zinter

Returns the intersection of `keys` without storing it. Needs Redis 6.2 or newer.

#### zinterstore

Computes the intersection of `keys`, stores it in `to`, and returns the resulting cardinality.

Optional `weights` multiply each input set's scores; `aggregate` may be `"SUM"`, `"MIN"`,
or `"MAX"`.

#### zlexcount

Returns the number of members in lexicographical range `[min, max]`.

#### zmscore

Returns the scores of several members; a missing member becomes null. Needs Redis 6.2 or newer.

#### zpopmax

Takes the member with the highest score off the set, or null when it is empty.

#### zpopmax_many

Takes up to `count` members with the highest scores off the set.

#### zpopmin

Takes the member with the lowest score off the set, or null when it is empty.

#### zpopmin_many

Takes up to `count` members with the lowest scores off the set.

#### zrandmember

Returns a random member from a sorted set, or null when empty. Needs Redis 6.2+.

#### zrandmembers

Returns `count` random members from a sorted set. A negative `count` may repeat members.
Needs Redis 6.2+.

#### zrandmembers_with_scores

Returns `count` random members with their scores from a sorted set. Needs Redis 6.2+.

#### zrange

Returns the members between two positions, lowest score first.

Negative positions count from the end, so `zrange(key, 0, -1)` is every member.
Setting `reverse: true` uses `ZRANGE ... REV`, which needs Redis 6.2 or newer.

#### zrange_by_lex

Returns the members in lexicographical range `[min, max]` (when all elements share a score).

Bounds use `-`, `+`, `[value`, or `(value`. Set `reverse: true` for descending order.

#### zrange_by_score

Returns the members with a score between `min` and `max`.

Lowest score first by default; set `reverse: true` for highest score first (`min` is
still the lower bound and `max` the upper bound). `count` above 0 returns at most that
many members, starting at `offset`.

#### zrange_by_score_with_scores

The same as `zrange_by_score`, with the score of every member.

#### zrange_with_scores

The same as `zrange`, with the score of every member.

Setting `reverse: true` uses `ZRANGE ... REV`, which needs Redis 6.2 or newer.

#### zrangestore

Stores the result of `ZRANGE` into `destination` and returns the number of stored elements.

With `by_score` or `by_lex`, `min` is always the lower bound and `max` the upper bound
even when `reverse: true`. Needs Redis 6.2 or newer.

#### zrank

Returns the position of a member, counted from the lowest score, or null when it is not
in the set.

#### zrem

Removes a member and returns whether it was there.

#### zrem_by_lex

Removes the members in lexicographical range `[min, max]` and returns how many were removed.

#### zrem_by_rank

Removes the members between two positions and returns how many were removed.

#### zrem_by_score

Removes the members with a score between `min` and `max` and returns how many were
removed.

#### zrem_many

Removes several members and returns how many were there.

#### zrevrank

Returns the position of a member, counted from the highest score.

#### zscan

Reads one page of a sorted set, as members with their scores.

#### zscan_iter

Walks every member and score of a sorted set, a page at a time.

#### zscore

Returns the score of a member, or null when it is not in the set.

#### zunion

Returns the union of `keys` without storing it. Needs Redis 6.2 or newer.

#### zunionstore

Computes the union of `keys`, stores it in `to`, and returns the resulting cardinality.

Optional `weights` multiply each input set's scores; `aggregate` may be `"SUM"`, `"MIN"`,
or `"MAX"`.

```js
// Thrown by every operation of this package.
+ union Error {
    connect(String)
    tls(String)
    auth(String, String)
    protocol(String)
    server(String, String)
    cluster(String, String)
    timeout(String)
    type(String)
    closed(String)

    + get error_code: String
    + get message: String
    + fn to_string() String
}
```

### Error

Thrown by every operation of this package.

- `connect(message)`: the TCP connection could not be opened, or reading and writing failed.
- `tls(message)`: the TLS handshake failed, or its settings could not be used.
- `auth(message, error_code)`: the server rejected the credentials, or asked for credentials that were not given.
- `protocol(message)`: the server sent bytes this package did not expect.
- `server(message, error_code)`: the server answered with an error reply. `error_code` holds its first word, such as
  `WRONGTYPE` or `NOSCRIPT`, and `message` the whole text.
- `cluster(message, error_code)`: the server is part of a cluster and answered that the command belongs somewhere
  else, or that the cluster is not serving it. A `Connection` does not follow redirects; a
  `Cluster` does, and throws this when it gave up or when the keys of a command are in
  different slots. `error_code` holds the word the server used (`MOVED`, `ASK`,
  `CROSSSLOT`, `CLUSTERDOWN` or `TRYAGAIN`) and `message` explains what it means.
- `timeout(message)`: a read ran past the connection timeout.
- `type(message)`: the reply had another shape than the called method expects.
- `closed(message)`: the connection is closed.

```js
// A geospatial item with longitude, latitude, and member name.
+ class GeoMember {
    // Latitude in degrees (-85.05112878 to 85.05112878).
    + latitude: float
    // Longitude in degrees (-180 to 180).
    + longitude: float
    // Member name.
    + member: String
}
```

### GeoMember

A geospatial item with longitude, latitude, and member name.

#### latitude

Latitude in degrees (-85.05112878 to 85.05112878).

#### longitude

Longitude in degrees (-180 to 180).

#### member

Member name.

```js
// Longitude and latitude coordinates returned by `geopos` or `geosearch`.
+ class GeoPosition {
    // Latitude in degrees.
    + latitude: float
    // Longitude in degrees.
    + longitude: float
}
```

### GeoPosition

Longitude and latitude coordinates returned by `geopos` or `geosearch`.

#### latitude

Latitude in degrees.

#### longitude

Longitude in degrees.

```js
// Search parameters for `geosearch` and `geosearchstore` (Redis 6.2+).
+ class GeoSearchOptions {
    // Stop as soon as `count` matches are found, without sorting all matches.
    + any: bool
    // Sort results nearest first.
    + asc: bool
    // Rectangular search height.
    + by_box_height: float
    // Rectangular search width (> 0 with `by_box_height` > 0 uses `BYBOX`).
    + by_box_width: float
    // Circular search radius (> 0 uses `BYRADIUS`).
    + by_radius: float
    // Maximum number of results to return (0 is unlimited).
    + count: uint
    // Sort results farthest first.
    + desc: bool
    // Center latitude when `from_member` is null.
    + from_lat: float
    // Center longitude when `from_member` is null.
    + from_lon: float
    // Center the search on an existing member in the key, or null to use `from_lon`/`from_lat`.
    + from_member: ?String
    // Distance unit: `"m"`, `"km"`, `"ft"`, or `"mi"`.
    + unit: String
    // Include coordinates in each result (`geosearch` only).
    + with_coord: bool
    // Include distance from center in each result (`geosearch` only).
    + with_dist: bool
    // Include 52-bit geohash integer in each result (`geosearch` only).
    + with_hash: bool
}
```

### GeoSearchOptions

Search parameters for `geosearch` and `geosearchstore` (Redis 6.2+).

#### any

Stop as soon as `count` matches are found, without sorting all matches.

#### asc

Sort results nearest first.

#### by_box_height

Rectangular search height.

#### by_box_width

Rectangular search width (> 0 with `by_box_height` > 0 uses `BYBOX`).

#### by_radius

Circular search radius (> 0 uses `BYRADIUS`).

#### count

Maximum number of results to return (0 is unlimited).

#### desc

Sort results farthest first.

#### from_lat

Center latitude when `from_member` is null.

#### from_lon

Center longitude when `from_member` is null.

#### from_member

Center the search on an existing member in the key, or null to use `from_lon`/`from_lat`.

#### unit

Distance unit: `"m"`, `"km"`, `"ft"`, or `"mi"`.

#### with_coord

Include coordinates in each result (`geosearch` only).

#### with_dist

Include distance from center in each result (`geosearch` only).

#### with_hash

Include 52-bit geohash integer in each result (`geosearch` only).

```js
// One match returned by `geosearch`.
+ class GeoSearchResult {
    // Distance from center in the requested unit, when `with_dist` was true.
    + distance: ?float
    // Raw 52-bit geohash integer, when `with_hash` was true.
    + hash: ?uint
    // Member name.
    + member: String
    // Coordinates of the member, when `with_coord` was true.
    + position: ?GeoPosition
}
```

### GeoSearchResult

One match returned by `geosearch`.

#### distance

Distance from center in the requested unit, when `with_dist` was true.

#### hash

Raw 52-bit geohash integer, when `with_hash` was true.

#### member

Member name.

#### position

Coordinates of the member, when `with_coord` was true.

```js
// One field and value returned by `HashScanIterator`.
+ class HashField {
    // The field name.
    + field: String
    // Its value.
    + value: String
}
```

### HashField

One field and value returned by `HashScanIterator`.

#### field

The field name.

#### value

Its value.

```js
// Walks the fields and values of a hash, one page at a time.
+ class HashScanIterator {
    // Collects all remaining fields into a `Map[String]`.
    + fn all() Map[String] !Error
    // Returns the next field and value, or null at the end.
    + fn next() ?HashField !Error
}
```

### HashScanIterator

Walks the fields and values of a hash, one page at a time.

#### all

Collects all remaining fields into a `Map[String]`.

#### next

Returns the next field and value, or null at the end.

```js
// A client-side caching invalidation push received when `CLIENT TRACKING` is enabled (RESP3).
+ class Invalidation {
    // True when Redis asked the client to flush its entire local cache (null key list).
    + flush_all: bool
    // Keys whose cached values were invalidated.
    + keys: Array[String]
}
```

### Invalidation

A client-side caching invalidation push received when `CLIENT TRACKING` is enabled (RESP3).

#### flush_all

True when Redis asked the client to flush its entire local cache (null key list).

#### keys

Keys whose cached values were invalidated.

```js
// A message from a channel this connection is subscribed to.
+ class Message {
    // The channel the message was published to.
    + channel: String
    // What was published.
    + data: String
    // `message` for a channel, `pmessage` for one that matched a pattern, and `smessage` for a sharded channel.
    + kind: String
    // The pattern that matched, for a `pmessage`, and "" otherwise.
    + pattern: String
}
```

### Message

A message from a channel this connection is subscribed to.

#### channel

The channel the message was published to.

#### data

What was published.

#### kind

`message` for a channel, `pmessage` for one that matched a pattern, and `smessage` for a
sharded channel.

#### pattern

The pattern that matched, for a `pmessage`, and "" otherwise.

```js
// One pending entry returned by `xpending_range`.
+ class PendingEntry {
    // The consumer that currently holds the entry.
    + consumer: String
    // How many times this entry has been delivered.
    + deliveries: uint
    // The stream entry id.
    + id: String
    // Milliseconds elapsed since the entry was last delivered.
    + idle_ms: uint
}
```

### PendingEntry

One pending entry returned by `xpending_range`.

#### consumer

The consumer that currently holds the entry.

#### deliveries

How many times this entry has been delivered.

#### id

The stream entry id.

#### idle_ms

Milliseconds elapsed since the entry was last delivered.

```js
// What a consumer group still owes: how many entries are pending and who holds them.
+ class PendingSummary {
    // How many entries each consumer holds.
    + consumers: Map[uint]
    // How many entries were delivered and not acknowledged.
    + count: uint
    // The highest pending id, or "" when nothing is pending.
    + highest: String
    // The lowest pending id, or "" when nothing is pending.
    + lowest: String
}
```

### PendingSummary

What a consumer group still owes: how many entries are pending and who holds them.

#### consumers

How many entries each consumer holds.

#### count

How many entries were delivered and not acknowledged.

#### highest

The highest pending id, or "" when nothing is pending.

#### lowest

The lowest pending id, or "" when nothing is pending.

```js
// Several commands sent in one go.
+ class Pipeline {
    // How many commands are waiting to be sent.
    ~ count: uint

    // Adds a command. Nothing is sent until `exec` or `exec_discard`.
    + fn add(args: Array[String]) Pipeline
    // Adds a command given as byte slices, avoiding `Array[String]` allocations.
    + fn add_bytes(args: local &[local &[u8]]) Pipeline
    // Throws away the commands that were added but not sent.
    + fn clear() void
    // Queues `DECR key`.
    + fn decr(key: String) Pipeline
    // Queues `DECRBY key amount`.
    + fn decr_by(key: String, amount: int) Pipeline
    // Queues `DEL key`.
    + fn del(key: String) Pipeline
    // Queues `DEL key` from a byte slice directly.
    + fn del_bytes(key: local &[u8]) Pipeline
    // Sends every command added so far and returns their replies in order.
    + fn exec() Array[Value] !Error
    // Sends every command added so far and drains all replies without allocating `Array[Value]` or `Value` objects.
    + fn exec_discard() void !Error
    // Sends every command added so far and decodes every reply directly as `int` without allocating `Value` objects. Ideal for batched `INCR` / `DEL` / `EXISTS` pipelines.
    + fn exec_ints() Array[int] !Error
    // Sends every command added so far and decodes every reply directly as `?String` without allocating `Value` objects. Ideal for batched `GET` / `HGET` pipelines.
    + fn exec_strings() Array[?String] !Error
    // Queues `EXISTS key`.
    + fn exists(key: String) Pipeline
    // Queues `EXPIRE key seconds`.
    + fn expire(key: String, seconds: uint) Pipeline
    // Queues `GET key`.
    + fn get(key: String) Pipeline
    // Queues `GET key` from a byte slice directly.
    + fn get_bytes(key: local &[u8]) Pipeline
    // Queues `HDEL key field`.
    + fn hdel(key: String, field: String) Pipeline
    // Queues `HGET key field`.
    + fn hget(key: String, field: String) Pipeline
    // Queues `HGET key field` from byte slices directly.
    + fn hget_bytes(key: local &[u8], field: local &[u8]) Pipeline
    // Queues `HGETALL key`.
    + fn hgetall(key: String) Pipeline
    // Queues `HSET key field value`.
    + fn hset(key: String, field: String, value: String) Pipeline
    // Queues `HSET key field value` from byte slices directly.
    + fn hset_bytes(key: local &[u8], field: local &[u8], value: local &[u8]) Pipeline
    // Queues `INCR key`.
    + fn incr(key: String) Pipeline
    // Queues `INCRBY key amount`.
    + fn incr_by(key: String, amount: int) Pipeline
    // Queues `LPOP key`.
    + fn lpop(key: String) Pipeline
    // Queues `LPUSH key value`.
    + fn lpush(key: String, value: String) Pipeline
    // Queues `LRANGE key start stop`.
    + fn lrange(key: String, start: int (0), stop: int (-1)) Pipeline
    // Queues `PEXPIRE key milliseconds`.
    + fn pexpire(key: String, milliseconds: uint) Pipeline
    // Queues `PING`.
    + fn ping() Pipeline
    // Queues `PTTL key`.
    + fn pttl(key: String) Pipeline
    // Queues `PUBLISH channel message`.
    + fn publish(channel: String, message: String) Pipeline
    // Queues `RPOP key`.
    + fn rpop(key: String) Pipeline
    // Queues `RPUSH key value`.
    + fn rpush(key: String, value: String) Pipeline
    // Queues `SADD key member`.
    + fn sadd(key: String, member: String) Pipeline
    // Queues `SET key value` with optional expiry and condition flags.
    + fn set(key: String, value: String, expire_seconds: uint (0), expire_ms: uint (0), if_not_exists: bool (false), if_exists: bool (false), keep_ttl: bool (false)) Pipeline
    // Queues `SET key value` from byte slices directly.
    + fn set_bytes(key: local &[u8], value: local &[u8], expire_seconds: uint (0), expire_ms: uint (0), if_not_exists: bool (false), if_exists: bool (false), keep_ttl: bool (false)) Pipeline
    // Queues `SMEMBERS key`.
    + fn smembers(key: String) Pipeline
    // Queues `SREM key member`.
    + fn srem(key: String, member: String) Pipeline
    // Queues `TTL key`.
    + fn ttl(key: String) Pipeline
    // Queues `UNLINK key`.
    + fn unlink(key: String) Pipeline
    // Queues `ZADD key score member`.
    + fn zadd(key: String, score: float, member: String) Pipeline
    // Queues `ZRANGE key start stop [REV]`.
    + fn zrange(key: String, start: int (0), stop: int (-1), reverse: bool (false)) Pipeline
    // Queues `ZREM key member`.
    + fn zrem(key: String, member: String) Pipeline
    // Queues `ZSCORE key member`.
    + fn zscore(key: String, member: String) Pipeline
}
```

### Pipeline

Several commands sent in one go.

Every command still has to travel to the server, but a pipeline pays for one round trip
instead of one per command, which is what makes a batch of small writes fast. The replies
come back in the order the commands were added.

```valk
let pipe = con.pipeline()
pipe.set("a", "1").incr("a").get("a")
let replies = pipe.exec() ! panic("%{E.message}")
println(replies.get(1) !! .to_int()) // 2
```

#### count

How many commands are waiting to be sent.

#### add

Adds a command. Nothing is sent until `exec` or `exec_discard`.

#### add_bytes

Adds a command given as byte slices, avoiding `Array[String]` allocations.

#### clear

Throws away the commands that were added but not sent.

#### decr

Queues `DECR key`.

#### decr_by

Queues `DECRBY key amount`.

#### del

Queues `DEL key`.

#### del_bytes

Queues `DEL key` from a byte slice directly.

#### exec

Sends every command added so far and returns their replies in order.

A command that failed is an `error` value in the result rather than a thrown error, so
that one failure does not hide the replies of the others.

#### exec_discard

Sends every command added so far and drains all replies without allocating `Array[Value]`
or `Value` objects.

Ideal for write-heavy batches where individual replies are not needed. Server error
replies are discarded along with normal replies; transport, timeout, and protocol errors
are thrown.

#### exec_ints

Sends every command added so far and decodes every reply directly as `int` without
allocating `Value` objects. Ideal for batched `INCR` / `DEL` / `EXISTS` pipelines.

#### exec_strings

Sends every command added so far and decodes every reply directly as `?String` without
allocating `Value` objects. Ideal for batched `GET` / `HGET` pipelines.

If any command returns a server error, remaining replies are drained cleanly so the
connection stays synchronized, and the first error is thrown.

#### exists

Queues `EXISTS key`.

#### expire

Queues `EXPIRE key seconds`.

#### get

Queues `GET key`.

#### get_bytes

Queues `GET key` from a byte slice directly.

#### hdel

Queues `HDEL key field`.

#### hget

Queues `HGET key field`.

#### hget_bytes

Queues `HGET key field` from byte slices directly.

#### hgetall

Queues `HGETALL key`.

#### hset

Queues `HSET key field value`.

#### hset_bytes

Queues `HSET key field value` from byte slices directly.

#### incr

Queues `INCR key`.

#### incr_by

Queues `INCRBY key amount`.

#### lpop

Queues `LPOP key`.

#### lpush

Queues `LPUSH key value`.

#### lrange

Queues `LRANGE key start stop`.

#### pexpire

Queues `PEXPIRE key milliseconds`.

#### ping

Queues `PING`.

#### pttl

Queues `PTTL key`.

#### publish

Queues `PUBLISH channel message`.

#### rpop

Queues `RPOP key`.

#### rpush

Queues `RPUSH key value`.

#### sadd

Queues `SADD key member`.

#### set

Queues `SET key value` with optional expiry and condition flags.

#### set_bytes

Queues `SET key value` from byte slices directly.

#### smembers

Queues `SMEMBERS key`.

#### srem

Queues `SREM key member`.

#### ttl

Queues `TTL key`.

#### unlink

Queues `UNLINK key`.

#### zadd

Queues `ZADD key score member`.

#### zrange

Queues `ZRANGE key start stop [REV]`.

#### zrem

Queues `ZREM key member`.

#### zscore

Queues `ZSCORE key member`.

```js
// A set of connections that are opened once and handed out as they are needed.
+ class Pool {
    // Whether `get` checks an idle connection with a `PING` before handing it out, which costs a round trip and catches a connection the server closed in the meantime.
    + check_on_get: bool
    // Whether `close` was called on this pool.
    ~ closed: bool
    // The settings new connections are opened with.
    + config: Config
    // How many connections are handed out at this moment.
    ~ in_use: uint
    // The greatest number of connections that may exist at one time, idle and handed out together. 0 is no limit.
    + max_connections: uint
    // How many idle connections are kept. Connections given back beyond this are closed.
    + max_idle: uint
    // Maximum time an idle connection is kept before being closed, in milliseconds. 0 is no limit.
    + max_idle_time_ms: uint
    // Maximum total lifetime of a connection before being closed, in milliseconds. 0 is no limit.
    + max_lifetime_ms: uint
    // Where the sentinels are, for a pool made with `from_sentinel`; null for a fixed server.
    ~ sentinel: ?SentinelConfig
    // How many connections the pool has: idle plus handed out.
    ~ size: uint
    // How long `get` waits for a connection to come back when the pool is at its limit, in milliseconds. It throws `timeout` after that; 0 waits forever.
    + wait_timeout_ms: uint

    // Closes the pool: closes all idle connections, rejects future `get` calls with `closed`, wakes any waiting callers, and closes checked-out connections when they are returned.
    + fn close() void
    // Closes every idle connection. Connections that are handed out are left alone and close when they are given back.
    + fn close_idle() void
    // Creates a pool whose connections go to the primary the sentinels name, and that follows a failover.
    + static fn from_sentinel(sentinel: SentinelConfig, max_connections: uint (16), max_idle: uint (8)) Pool
    // Takes a connection out of the pool, opening one when none is idle.
    + fn get() Connection !Error
    // Creates a pool. No connection is opened until the first `get`.
    + static fn new(config: Config, max_connections: uint (16), max_idle: uint (8)) Pool
    // Gives a connection back.
    + fn put(con: Connection) void
    // Returns a snapshot of pool health and usage counters.
    + fn stats() PoolStats
    // Borrows a connection, runs `action`, and always returns the connection to the pool.
    + fn with[T](action: local fn(Connection)(T !Error)) T !Error
    // Alias for `with`: borrows a connection, runs `action`, and always returns it to the pool.
    + fn with_client[T](action: local fn(Connection)(T !Error)) T !Error
}
```

### Pool

A set of connections that are opened once and handed out as they are needed.

A pool belongs to one thread, like the connections in it: a server that renders on several
worker threads gives every thread its own through a `global`, since every thread runs the
global initializers.

```valk
global cache: redis.Pool (redis.Pool.new(redis.Config { host: "127.0.0.1" }, 16))

fn handler(req: http.Request) http.Response {
    let con = cache.get() ! return http.Response.text("cache down", 503)
    defer cache.put(con)
    return http.Response.text(con.get("page") ! null ?? "")
}
```

`get` hands out an idle connection or opens one, and `put` gives it back, so `put` belongs
in a `defer` right after the `get`: a connection that is never given back keeps its place in
the pool until the program ends. `with` handles `get` and `put` automatically.

#### check_on_get

Whether `get` checks an idle connection with a `PING` before handing it out, which costs
a round trip and catches a connection the server closed in the meantime.

#### closed

Whether `close` was called on this pool.

#### config

The settings new connections are opened with.

#### in_use

How many connections are handed out at this moment.

#### max_connections

The greatest number of connections that may exist at one time, idle and handed out
together. 0 is no limit.

#### max_idle

How many idle connections are kept. Connections given back beyond this are closed.

#### max_idle_time_ms

Maximum time an idle connection is kept before being closed, in milliseconds. 0 is no limit.

#### max_lifetime_ms

Maximum total lifetime of a connection before being closed, in milliseconds. 0 is no limit.

#### sentinel

Where the sentinels are, for a pool made with `from_sentinel`; null for a fixed server.

#### size

How many connections the pool has: idle plus handed out.

#### wait_timeout_ms

How long `get` waits for a connection to come back when the pool is at its limit, in
milliseconds. It throws `timeout` after that; 0 waits forever.

#### close

Closes the pool: closes all idle connections, rejects future `get` calls with `closed`,
wakes any waiting callers, and closes checked-out connections when they are returned.

#### close_idle

Closes every idle connection. Connections that are handed out are left alone and close
when they are given back.

#### from_sentinel

Creates a pool whose connections go to the primary the sentinels name, and that follows
a failover.

Every new connection asks the sentinels, as `connect_sentinel` does. A connection that
was dropped, or whose server refused a write with `READONLY` because it became a
replica, is closed when it is given back, and so is every idle one, since they lead to
the same server. The next `get` connects to the new primary. The command that met the
failover still throws: retry it if it is safe to.

```valk
global cache: redis.Pool (redis.Pool.from_sentinel(redis.SentinelConfig {
    sentinels: .{ "10.0.0.1:26379", "10.0.0.2:26379" }
    master_name: "cache"
}, 16))
```

#### get

Takes a connection out of the pool, opening one when none is idle.

Waits when the pool is at `max_connections` and every connection is handed out, and
throws `timeout` when none comes back in time. Throws `closed` after `close`. Give the
connection back with `put`.

#### new

Creates a pool. No connection is opened until the first `get`.

#### put

Gives a connection back.

A connection that is closed, tainted, in a transaction, has unsent bytes or unread
pushes, changed its database, is still subscribed, exceeded `max_lifetime_ms`, or is
beyond `max_idle` is closed instead of kept, so that what comes out of `get` is always
a clean connection ready for a command. Calling `put` twice for the same checkout is a
safe no-op.

#### stats

Returns a snapshot of pool health and usage counters.

#### with

Borrows a connection, runs `action`, and always returns the connection to the pool.

#### with_client

Alias for `with`: borrows a connection, runs `action`, and always returns it to the pool.

```js
// Snapshot of connection pool health and usage counters returned by `Pool.stats()`.
+ class PoolStats {
    // Total connections closed or evicted by this pool.
    + closed_count: uint
    // Total connections opened by this pool.
    + created: uint
    // Checkouts served from an idle connection.
    + hits: uint
    // Idle connections ready to be reused.
    + idle: uint
    // Connections currently checked out.
    + in_use: uint
    // Checkouts that opened a new connection.
    + misses: uint
    // Total live connections (idle plus in use).
    + size: uint
    // Checkouts that timed out waiting for a connection.
    + timeouts: uint
    // Callers currently waiting for a connection.
    + waiters: uint
}
```

### PoolStats

Snapshot of connection pool health and usage counters returned by `Pool.stats()`.

#### closed_count

Total connections closed or evicted by this pool.

#### created

Total connections opened by this pool.

#### hits

Checkouts served from an idle connection.

#### idle

Idle connections ready to be reused.

#### in_use

Connections currently checked out.

#### misses

Checkouts that opened a new connection.

#### size

Total live connections (idle plus in use).

#### timeouts

Checkouts that timed out waiting for a connection.

#### waiters

Callers currently waiting for a connection.

```js
// One member popped by `bzpopmin` or `bzpopmax`, including the key it came from.
+ class PoppedMember {
    // The sorted set key the member was popped from.
    + key: String
    // The member.
    + member: String
    // Its score.
    + score: float
}
```

### PoppedMember

One member popped by `bzpopmin` or `bzpopmax`, including the key it came from.

#### key

The sorted set key the member was popped from.

#### member

The member.

#### score

Its score.

```js
// Walks the keys of a database, or the members of a set, one page at a time.
+ class ScanIterator {
    // Returns everything that is left in one array.
    + fn all() Array[String] !Error
    // Returns the next key or member, or null at the end.
    + fn next() ?String !Error
}
```

### ScanIterator

Walks the keys of a database, or the members of a set, one page at a time.

`next` returns null once the walk is over. On a cluster, `scan_iter` walks one primary
after the other.

#### all

Returns everything that is left in one array.

Only safe on a keyspace small enough to hold in memory; that is what `next` is for.

#### next

Returns the next key or member, or null at the end.

```js
// One member of a sorted set with its score.
+ class ScoredMember {
    // The member.
    + member: String
    // Its score.
    + score: float
}
```

### ScoredMember

One member of a sorted set with its score.

#### member

The member.

#### score

Its score.

```js
// A Lua script that is sent to the server once and then run by its SHA-1.
+ class Script {
    // The SHA-1 of the source, which is the name the server knows it by.
    ~ sha: String
    // The Lua source.
    + source: String

    // Creates a script. Nothing is sent to a server until it runs.
    + static fn new(source: String) Script
    // Runs the script and returns its reply.
    + fn run(con: Client, keys: Array[String] (.{}), args: Array[String] (.{})) Value !Error
    // Read-only variant of `run`: tries `EVALSHA_RO` and falls back to `EVAL_RO` (Redis 7.0+).
    + fn run_ro(con: Client, keys: Array[String] (.{}), args: Array[String] (.{})) Value !Error
}
```

### Script

A Lua script that is sent to the server once and then run by its SHA-1.

`run` tries `EVALSHA` first and falls back to `EVAL` when the server does not know the
script yet, or forgot it after a restart or a `SCRIPT FLUSH`.

```valk
global take_token: redis.Script (redis.Script.new("
    local left = tonumber(redis.call('GET', KEYS[1]) or ARGV[1])
    if left <= 0 then return 0 end
    redis.call('DECR', KEYS[1])
    return left
"))

let left = take_token.run(con, .{ "tokens" }, .{ "10" }) ! panic("%{E.message}")
```

#### sha

The SHA-1 of the source, which is the name the server knows it by.

#### source

The Lua source.

#### new

Creates a script. Nothing is sent to a server until it runs.

#### run

Runs the script and returns its reply.

`con` is a `Connection` or a `Cluster`.

#### run_ro

Read-only variant of `run`: tries `EVALSHA_RO` and falls back to `EVAL_RO` (Redis 7.0+).

```js
// Where to find a primary through Sentinel.
+ class SentinelConfig {
    // Whether the connection is checked with `ROLE` before it is handed back, so that a sentinel that named a replica is not mistaken for the primary.
    + check_role: bool
    // Client name sent with `CLIENT SETNAME` on the primary connection, or "" to skip.
    + client_name: String
    // The database to select on the primary.
    + db: uint
    // The name the sentinels watch the primary under.
    + master_name: String
    // The password of the primary, or "" when it has none.
    + password: String
    // The protocol to speak with the primary: 2 or 3.
    + protocol: uint
    // Default socket read timeout after connecting to the primary, in milliseconds. 0 waits forever.
    + read_timeout_ms: uint
    // The password of the sentinels themselves, if they ask for one.
    + sentinel_password: String
    // TLS settings for connecting to the sentinels, or null for plaintext.
    + sentinel_tls: ?TlsOptions
    // The ACL user of the sentinels themselves, or "" to log in with `sentinel_password` alone.
    + sentinel_username: String
    // The sentinels, as `host:port` (or `[ipv6]:port`), tried in the order they are given.
    + sentinels: Array[String]
    // How long connecting to a sentinel or to the primary (and handshake/ROLE checks) may take, in milliseconds.
    + timeout_ms: uint
    // TLS for the primary, or null.
    + tls: ?TlsOptions
    // The ACL user of the primary, or "" to log in with the password alone.
    + username: String
    // Default socket write timeout after connecting to the primary, in milliseconds. 0 waits forever.
    + write_timeout_ms: uint
}
```

### SentinelConfig

Where to find a primary through Sentinel.

Sentinel is what a redis pair uses to survive losing the primary: the sentinels watch it, and
when it goes they agree on the replica that takes over. A program asks them where to connect
rather than remembering an address that may be the wrong one by now.

#### check_role

Whether the connection is checked with `ROLE` before it is handed back, so that a
sentinel that named a replica is not mistaken for the primary.

#### client_name

Client name sent with `CLIENT SETNAME` on the primary connection, or "" to skip.

#### db

The database to select on the primary.

#### master_name

The name the sentinels watch the primary under.

#### password

The password of the primary, or "" when it has none.

#### protocol

The protocol to speak with the primary: 2 or 3.

#### read_timeout_ms

Default socket read timeout after connecting to the primary, in milliseconds. 0 waits forever.

#### sentinel_password

The password of the sentinels themselves, if they ask for one.

#### sentinel_tls

TLS settings for connecting to the sentinels, or null for plaintext.

#### sentinel_username

The ACL user of the sentinels themselves, or "" to log in with `sentinel_password` alone.

#### sentinels

The sentinels, as `host:port` (or `[ipv6]:port`), tried in the order they are given.

#### timeout_ms

How long connecting to a sentinel or to the primary (and handshake/ROLE checks) may take,
in milliseconds.

#### tls

TLS for the primary, or null.

#### username

The ACL user of the primary, or "" to log in with the password alone.

#### write_timeout_ms

Default socket write timeout after connecting to the primary, in milliseconds. 0 waits forever.

```js
// Options for `set_options`.
+ class SetOptions {
    // Expire at this Unix timestamp in milliseconds (`PXAT`, Redis 6.2+). 0 skips.
    + expire_at_ms: uint
    // Expire at this Unix timestamp in seconds (`EXAT`, Redis 6.2+). 0 skips.
    + expire_at_seconds: uint
    // Expire after this many milliseconds (`PX`). 0 skips.
    + expire_ms: uint
    // Expire after this many seconds (`EX`). 0 skips.
    + expire_seconds: uint
    // Return the old string value stored at the key, or null (`GET`, Redis 6.2+).
    + get: bool
    // Keep the existing TTL (`KEEPTTL`).
    + keep_ttl: bool
    // Only set the key if it does not already exist (`NX`).
    + nx: bool
    // Only set the key if it already exists (`XX`).
    + xx: bool
}
```

### SetOptions

Options for `set_options`.

#### expire_at_ms

Expire at this Unix timestamp in milliseconds (`PXAT`, Redis 6.2+). 0 skips.

#### expire_at_seconds

Expire at this Unix timestamp in seconds (`EXAT`, Redis 6.2+). 0 skips.

#### expire_ms

Expire after this many milliseconds (`PX`). 0 skips.

#### expire_seconds

Expire after this many seconds (`EX`). 0 skips.

#### get

Return the old string value stored at the key, or null (`GET`, Redis 6.2+).

#### keep_ttl

Keep the existing TTL (`KEEPTTL`).

#### nx

Only set the key if it does not already exist (`NX`).

#### xx

Only set the key if it already exists (`XX`).

```js
// The entries one stream returned from `xread` or `xreadgroup`.
+ class StreamEntries {
    // The entries, oldest first.
    + entries: Array[StreamEntry]
    // The stream these entries came from.
    + stream: String
}
```

### StreamEntries

The entries one stream returned from `xread` or `xreadgroup`.

#### entries

The entries, oldest first.

#### stream

The stream these entries came from.

```js
// One entry of a stream: its id and its fields.
+ class StreamEntry {
    // The fields of the entry.
    + fields: Map[String]
    // The id, as `<milliseconds>-<sequence>`.
    + id: String
}
```

### StreamEntry

One entry of a stream: its id and its fields.

#### fields

The fields of the entry.

#### id

The id, as `<milliseconds>-<sequence>`.

```js
// TLS settings for a connection.
+ class TlsOptions {
    // A directory of certificate authorities to trust, instead of the system bundle.
    + ca_dir: ?String
    // A PEM file with the certificate authorities to trust, instead of the system bundle.
    + ca_file: ?String
    // A PEM file with the client certificate, optionally followed by the intermediate certificates, sent when the server asks for one.
    + certificate_file: ?String
    // The name to check the certificate against, and to send as SNI. Empty uses the host that was connected to.
    + host: String
    // The password of an encrypted private key.
    + key_password: String
    // The PEM private key of `certificate_file`. Null reads it from `certificate_file`.
    + private_key_file: ?String
    // Whether the certificate of the server is checked.
    + verify: bool
}
```

### TlsOptions

TLS settings for a connection.

The defaults verify the server certificate against the system CA bundle, which is what a
managed Redis with a certificate from a public CA needs. A server with a self-signed
certificate needs its certificate in `ca_file`, or `verify: false` to check nothing, which
leaves the connection open to a machine in the middle.

A server started with `tls-auth-clients yes` wants a client certificate: set
`certificate_file` and `private_key_file`.

#### ca_dir

A directory of certificate authorities to trust, instead of the system bundle.

#### ca_file

A PEM file with the certificate authorities to trust, instead of the system bundle.

#### certificate_file

A PEM file with the client certificate, optionally followed by the intermediate
certificates, sent when the server asks for one.

#### host

The name to check the certificate against, and to send as SNI. Empty uses the host that
was connected to.

#### key_password

The password of an encrypted private key.

#### private_key_file

The PEM private key of `certificate_file`. Null reads it from `certificate_file`.

#### verify

Whether the certificate of the server is checked.

```js
// A reply from the server, or one item of a reply.
+ class Value {
    // The first word of an error reply, such as `WRONGTYPE`, or the three letter format of a verbatim string, such as `txt`. Empty for every other kind.
    + code: String
    // The parts of an `array`, `set`, `push` or `map` reply, null otherwise. A `map` keeps its keys and values as one flat list: key, value, key, value, ...
    + items: ?Array[Value]
    // Which of the kinds this value is.
    + type: TYPE

    // Returns the number of items of an aggregate reply, or 0 for every other kind.
    + get count: uint
    // Returns the item at `index`. Backs `value[0]`.
    + fn get(index: uint) Value !LookupError
    // Returns whether this reply holds several items (`array`, `set`, `map` or `push`).
    + fn is_array() bool
    // Returns whether this is an error reply. Only replies nested in an array can be errors; a command that fails throws `server` instead.
    + fn is_error() bool
    // Returns whether this is the null reply.
    + fn is_null() bool
    // Returns a null value, what the server sends for a missing key.
    + static fn null() Value
    // Returns a string value, what most replies are.
    + static fn of(text: String) Value
    // Returns an array value holding `items`.
    + static fn of_array(items: Array[Value]) Value
    // Returns a bool value.
    + static fn of_bool(value: bool) Value
    // Returns a floating point value.
    + static fn of_float(number: float) Value
    // Returns an integer value.
    + static fn of_int(number: int) Value
    // Returns the items of an aggregate reply, or an empty array.
    + fn to_array() Array[Value]
    // Returns the value as a bool: a RESP3 bool as it is, `OK` and any number other than 0 as true, null and everything else as false.
    + fn to_bool() bool
    // Returns the value as a float; text is parsed, null is 0.
    + fn to_float() float
    // Returns the value as an integer; text is parsed, floats are truncated, null is 0.
    + fn to_int() int
    // Returns every item as an integer.
    + fn to_ints() Array[int]
    // Parses the value as JSON. Returns json null when the text is not valid JSON.
    + fn to_json() Value
    // Reads a field/value reply, such as `HGETALL` or `CONFIG GET`, as a map.
    + fn to_map() Map[Value]
    // Returns the value as text: the bytes of a string reply, the digits of a number, `1` or `0` for a bool, the message of an error, and "" for null and for aggregates.
    + fn to_string() String
    // The same as `to_map`, with the values as text.
    + fn to_string_map() Map[String]
    // Like `to_string`, but null for the null reply, which is how a missing key is told apart from an empty one.
    + fn to_string_or_null() ?String
    // Returns every item as text. Null items become "".
    + fn to_strings() Array[String]
    // Returns every item as text, keeping null items as null. `MGET` uses this.
    + fn to_strings_or_null() Array[?String]
    // Returns the value as an unsigned integer; negative numbers become 0.
    + fn to_uint() uint
}
```

### Value

A reply from the server, or one item of a reply.

Bulk and simple strings both become `string`, so `to_string()` is what most replies need.
Aggregate replies keep their parts in `items`; `to_strings()` and `to_map()` turn those
into the usual shapes. A RESP2 `HGETALL` sends a flat array and a RESP3 one sends a map,
and `to_map()` reads both.

#### code

The first word of an error reply, such as `WRONGTYPE`, or the three letter format of a
verbatim string, such as `txt`. Empty for every other kind.

#### items

The parts of an `array`, `set`, `push` or `map` reply, null otherwise. A `map` keeps
its keys and values as one flat list: key, value, key, value, ...

#### type

Which of the kinds this value is.

#### count

Returns the number of items of an aggregate reply, or 0 for every other kind.

#### get

Returns the item at `index`. Backs `value[0]`.

Throws `missing` when the reply has no such item.

#### is_array

Returns whether this reply holds several items (`array`, `set`, `map` or `push`).

#### is_error

Returns whether this is an error reply. Only replies nested in an array can be errors;
a command that fails throws `server` instead.

#### is_null

Returns whether this is the null reply.

#### null

Returns a null value, what the server sends for a missing key.

#### of

Returns a string value, what most replies are.

#### of_array

Returns an array value holding `items`.

#### of_bool

Returns a bool value.

#### of_float

Returns a floating point value.

#### of_int

Returns an integer value.

#### to_array

Returns the items of an aggregate reply, or an empty array.

#### to_bool

Returns the value as a bool: a RESP3 bool as it is, `OK` and any number other than 0 as
true, null and everything else as false.

#### to_float

Returns the value as a float; text is parsed, null is 0.

#### to_int

Returns the value as an integer; text is parsed, floats are truncated, null is 0.

#### to_ints

Returns every item as an integer.

#### to_json

Parses the value as JSON. Returns json null when the text is not valid JSON.

#### to_map

Reads a field/value reply, such as `HGETALL` or `CONFIG GET`, as a map.

Works for both the flat array RESP2 sends and the map RESP3 sends. An odd number of
items drops the last one.

#### to_string

Returns the value as text: the bytes of a string reply, the digits of a number, `1` or
`0` for a bool, the message of an error, and "" for null and for aggregates.

#### to_string_map

The same as `to_map`, with the values as text.

#### to_string_or_null

Like `to_string`, but null for the null reply, which is how a missing key is told apart
from an empty one.

#### to_strings

Returns every item as text. Null items become "".

#### to_strings_or_null

Returns every item as text, keeping null items as null. `MGET` uses this.

#### to_uint

Returns the value as an unsigned integer; negative numbers become 0.

```js
// Walks the members and scores of a sorted set, one page at a time.
+ class ZsetScanIterator {
    // Collects all remaining members into an `Array[ScoredMember]`.
    + fn all() Array[ScoredMember] !Error
    // Returns the next member and score, or null at the end.
    + fn next() ?ScoredMember !Error
}
```

### ZsetScanIterator

Walks the members and scores of a sorted set, one page at a time.

#### all

Collects all remaining members into an `Array[ScoredMember]`.

#### next

Returns the next member and score, or null at the end.
