
# valk-redis

A Redis client for [Valk](https://valk-lang.dev). Purely written in Valk, with no os-package
dependencies: it speaks RESP over `valk.net` and needs nothing installed besides a server.

Works with Redis and Valkey, over RESP2 (every version) or RESP3 (Redis 6 and newer), with or
without TLS.

Requires Valk 0.9.1 or newer.

## Install

```
vman install github.com/0xlorenz/valk-redis
```

## Example

```rust
use redis

let con = redis.connect("127.0.0.1", 6379) ! panic("Failed to connect: %{E.message}")
defer con.close()

// Strings and counters
con.set("greeting", "hello", 60) ! panic("%{E.message}")     // with a 60 second lifetime
let greeting = con.get("greeting") ! panic("%{E.message}")   // null when the key is missing
let visits = con.incr("visits") ! panic("%{E.message}")

// Hashes, lists, sets and sorted sets
con.hset_many("user:1", .{ "name" => "Ada", "role" => "admin" }) ! panic("%{E.message}")
let user = con.hgetall("user:1") ! panic("%{E.message}")     // Map[String]
con.rpush("jobs", "send-mail") ! panic("%{E.message}")
let job = con.blpop("jobs", 5) ! panic("%{E.message}")       // waits up to five seconds
con.zadd("board", 30, "ada") ! panic("%{E.message}")
let top = con.zrange_with_scores("board", 0, 9, true) ! panic("%{E.message}")

// Anything this package has no method for
con.run(.{ "SET", "visits", 1, "EX", 60 }) ! panic("%{E.message}")
let ttl = con.run(.{ "TTL", "visits" }) ! panic("%{E.message}")
println(ttl.to_int())
```

Values are sent as bytes, so a `String` holding any byte works, and numbers convert to text
on their own: `con.set("n", 42)` and `con.run(.{ "EXPIRE", key, 60 })` need no formatting.

## Connecting

```rust
// host, port, password, database, username, connect timeout in ms, protocol
let con = redis.connect("127.0.0.1", 6379, "secret", 0, "", 5000, 3) ! panic("%{E.message}")

// Or from a URL: rediss:// connects over TLS, unix:// or redis+unix:// over a Unix domain socket
let con = redis.connect_url("rediss://default:secret@cache.example.com:6380/2") ! panic("%{E.message}")
let con = redis.connect_url("unix://:secret@/var/run/redis/redis.sock?db=2") ! panic("%{E.message}")
let con = redis.connect_url("redis+unix:///var/run/redis/redis.sock?db=2") ! panic("%{E.message}")

// Or directly over a Unix domain socket
let con = redis.connect_unix("/var/run/redis/redis.sock", "secret", 2) ! panic("%{E.message}")

// Or from settings, which is also what a pool takes
let con = redis.connect_with(redis.Config {
    host: "cache.example.com"
    port: 6380
    password: "secret"
    client_name: "api-worker"       // sent via CLIENT SETNAME on connect
    read_timeout_ms: 5000           // default I/O timeouts (0 = wait forever)
    write_timeout_ms: 5000
    tls: .{}                        // verifies against the system certificate authorities
}) ! panic("%{E.message}")
```

A password alone is a server with `requirepass`; a username and password together are an ACL
user. `protocol` 3 asks for RESP3, which gives maps, sets, doubles, streamed replies, and
out-of-band pushes their own types, and lets a subscribed connection keep running ordinary
commands. Every method of this package works the same on both protocols.

URLs accept unified query parameters across `redis://`, `rediss://`, `unix://`, and
`redis+unix://`: `db`, `username`, `password`, `protocol` (`2` or `3`), `client_name`,
`read_timeout_ms`, and `write_timeout_ms`.

Once the connection is up, `read_timeout_ms` and `write_timeout_ms` default to 0 (wait forever)
so that blocking commands such as `blpop` work; set them on `Config` or call
`con.set_timeouts(read_ms, write_ms)`. `Config` also exposes configurable RESP parser DoS limits
(`max_depth`, `max_bulk_size`, `max_line_length`, `max_items`, and `max_pushes`).

A connection carries one command at a time, so it belongs to one coroutine or one thread. Give
every worker its own, or take them from a `Pool`.

### TLS

`tls: .{}` verifies the certificate of the server against the system certificate authorities,
which is what a managed Redis needs. A server with a self-signed certificate needs that
certificate:

```rust
tls: .{ ca_file: "/etc/redis/server.crt" }   // trust this authority instead of the system ones
tls: .{ verify: false }                      // check nothing, open to a machine in the middle
tls: .{ host: "cache.internal" }             // name to check and to send as SNI
```

A server started with `tls-auth-clients yes` wants a certificate from the client as well:

```rust
tls: .{
    ca_file: "/etc/redis/ca.crt"
    certificate_file: "/etc/redis/client.crt"
    private_key_file: "/etc/redis/client.key"
    key_password: ""                         // for an encrypted key
}
```

## Sentinel

Where a redis pair is watched by sentinels, a program asks them where the primary is rather than
remembering an address that a failover may have made wrong:

```rust
let con = redis.connect_sentinel(redis.SentinelConfig {
    sentinels: .{ "10.0.0.1:26379", "10.0.0.2:26379", "10.0.0.3:26379" }
    master_name: "cache"
    password: "secret"
}) ! panic("%{E.message}")
```

Every sentinel is tried in turn, and one that cannot be reached or does not know the name is
passed over. The connection is then checked with `ROLE`, so a sentinel that is behind on a
failover cannot hand you a replica to write to; `check_role: false` turns that off.

`redis.sentinel_replicas(config)` lists the replicas the sentinels know, as `host:port`, for
reads that may be a moment behind the primary. Each `connect_sentinel` asks again, so a
connection opened after a failover reaches the new primary.

A pool made with `Pool.from_sentinel` opens its connections the same way and follows a
failover by itself. A connection that was dropped, or that met `READONLY` because its server
became a replica, is closed when it is given back, together with the idle ones, and the next
`get` asks the sentinels again. The command that ran into the failover still fails; retry it
when that is safe:

```rust
global cache: redis.Pool (redis.Pool.from_sentinel(redis.SentinelConfig {
    sentinels: .{ "10.0.0.1:26379", "10.0.0.2:26379" }
    master_name: "cache"
}, 16))
```

A pool made with `Pool.new` connects to the fixed address of its `Config`.

## Cluster

`connect_cluster` asks the first node that answers where the 16384 slots are, keeps a pool per
node, and sends every command to the node of its key. It has the same command methods as a
connection:

```rust
let cluster = redis.connect_cluster(redis.ClusterConfig {
    nodes: .{ "10.0.0.1:6379", "10.0.0.2:6379" }
    password: "secret"
    tls: .{}                         // the same login and TLS settings as a connection
}) ! panic("%{E.message}")

cluster.set("user:1", "Ada") ! panic("%{E.message}")
let name = cluster.get("user:1") ! panic("%{E.message}")

// The keys of one command share a slot: give them the same hash tag
cluster.mset(.{ "{user:1}:name" => "Ada", "{user:1}:role" => "admin" }) ! panic("%{E.message}")
```

Keys in different slots throw `cluster` with `CROSSSLOT` before anything is sent. A slot that
moved is followed (`MOVED` reads the new owner, `ASK` sends `ASKING` for that one command), and a
lost connection, `TRYAGAIN` or `CLUSTERDOWN` is retried up to `max_retries` times with a
doubling wait, which is how a failover is ridden out. A command that is retried after a lost
connection may have run already. `read_from_replicas: true` sends commands that only read to
the replicas.

A pipeline sends the commands of every node in one go and returns the replies in order:

```rust
let pipe = cluster.pipeline()
pipe.set("a", "1").set("b", "2").get("a")
let replies = pipe.exec() ! panic("%{E.message}")
```

For multi-key operations across arbitrary slots, `mget_batch`, `mset_batch`, `del_batch`, and
`unlink_batch` automatically group keys per node over a pipeline.

A transaction, a blocking command or a subscription needs one connection: `connection_for`
takes one to the primary of a key, and `put` gives it back. The keys of a transaction share the
slot of that key.

```rust
let con = cluster.connection_for("{user:1}") ! panic("%{E.message}")
defer cluster.put(con)
con.multi() ! panic("%{E.message}")
con.queue(.{ "INCR", "{user:1}:visits" }) ! panic("%{E.message}")
con.exec() ! panic("%{E.message}")
```

`keys`, `dbsize`, `scan_iter`, `flushdb`, `script_load`, and `function_load` cover every primary,
and `run_on_primaries` runs any command on each of them. A cluster client belongs to one thread,
like a pool; the coroutines of that thread can share it.

## Pools

A `Pool` opens connections as they are needed and hands them out again afterwards. It belongs
to one thread, like the connections in it, so a server gives every worker thread its own
through a `global`:

```rust
global cache: redis.Pool (redis.Pool.new(redis.Config { host: "127.0.0.1" }, 16))

fn handler(req: http.Request) http.Response {
    let con = cache.get() ! return http.Response.text("cache down", 503)
    defer cache.put(con)
    return http.Response.text((con.get("page") !? null) ?? "")
}
```

`get` waits when the pool is at `max_connections` and every connection is handed out, and
throws `timeout` after `wait_timeout_ms`. Waiting yields to the other coroutines on the thread
and wakes immediately when a connection returns. `max_idle` caps how many connections are kept
when they are given back; `max_idle_time_ms` and `max_lifetime_ms` evict stale or aging
connections; `check_on_get` pings an idle connection first, which costs a round trip and catches
one the server dropped. `pool.with(...)` / `pool.with_client(...)` borrows a connection, runs a
non-allocating `local fn` callback, and always returns it; `pool.stats()` reports pool counters
(`size`, `in_use`, `idle`, `waiters`, `hits`, `misses`, `timeouts`, `created`, `closed_count`);
`pool.close()` shuts the pool down and wakes any waiting callers.

Dirty connections — closed, `tainted` (after a timeout or protocol error), inside an open
`MULTI`/`WATCH`, holding unsent pipeline bytes or unread pushes, still subscribed, or switched
to another `db` — are automatically closed on `put` instead of returned to the idle list.

Keep a blocking command such as `blpop`, and a subscribed connection, out of a pool: both hold
their connection for as long as they run.

## High-performance & streaming APIs

Alongside the ergonomic `String` / `Value` methods, `Connection` (and `Cluster` where applicable)
provides zero-copy, buffer-reusing, and streaming APIs that avoid intermediate `Array[String]`,
`String`, and `Value` heap allocations:

```rust
// Zero-copy byte-slice arguments (no Array[String] or String copies)
con.set_bytes("blob:1", payload_bytes, 60) ! panic("%{E.message}")
let raw = con.get_bytes("blob:1") ! panic("%{E.message}")              // ?ByteBuffer
con.hset_bytes("hash:1", "field", payload_bytes) ! panic("%{E.message}")
con.run_bytes(.{ "SET", "k", "v" }) ! panic("%{E.message}")

// Reusable buffer and fixed stack-buffer reads
let buf = ByteBuffer.new(4096)
if con.get_into("blob:1", buf) ! panic("%{E.message}") { /* use buf */ }
if con.hget_into("hash:1", "field", buf) ! panic("%{E.message}") { /* use buf */ }
let stack_buf = [u8]{ 0 x 256 }
let len = con.get_in("small:key", stack_buf) ! panic("%{E.message}")   // ?uint

// O(64KB) constant-memory streaming for multi-MB blobs via io.Reader / io.Writer
con.set_stream("video:1", file_reader, total_bytes, 3600) ! panic("%{E.message}")
let written = con.get_stream("video:1", file_writer) ! panic("%{E.message}")

// Zero-alloc cluster slot calculation on byte slices
let slot = redis.key_slot_bytes(key_bytes)
```

Hot-path typed commands on `Connection` (`get`, `set`, `mget`, `hgetall`, `lrange`, `smembers`,
`zrange`, integer counters, etc.) also decode RESP directly without allocating intermediate
`Value` trees.

## Replies

Typed methods hand back what the command means: `?String` for a key that may be missing,
`uint` for a count, `bool` for a yes or no, `Map[String]` for a hash. `run` hands back a
`Value`, which converts:

```rust
let reply = con.run(.{ "GET", "visits" }) ! panic("%{E.message}")
reply.is_null()             // the key does not exist
reply.to_string()           // the bytes
reply.to_int()              // parsed as a number
reply.to_strings()          // an array reply as Array[String]
reply.to_string_map()       // a field/value reply as Map[String], flat array or RESP3 map
reply.to_json()             // parsed as JSON
```

A command the server refuses throws `server`, and `E.error_code` holds the first word of its
answer, such as `WRONGTYPE` or `NOSCRIPT`.

## Pipelines

A pipeline pays for one round trip instead of one per command. Typed helpers encode directly into
the output buffer with zero argument allocations; `exec_strings()` and `exec_ints()` decode
homogenous replies directly without allocating `Value` objects, and `exec_discard()` drains
replies without allocating `Array[Value]`:

```rust
let pipe = con.pipeline()
pipe.set("a", "1").incr("a").get("a")
let replies = pipe.exec() ! panic("%{E.message}")

// Direct-decoded batched reads / counters without Value allocations
let values = con.pipeline().get("k1").get("k2").exec_strings() ! panic("%{E.message}")
let counts = con.pipeline().incr("c1").incr("c2").exec_ints() ! panic("%{E.message}")

// Write-only batch discarding replies without allocating Value objects
con.pipeline().set("k1", "v1").set("k2", "v2").exec_discard() ! panic("%{E.message}")
```

A command that failed is an `error` value in the result of `exec()` rather than a thrown error,
so one failure does not hide the other replies.

## Transactions

```rust
con.watch(.{ "balance" }) ! panic("%{E.message}")
con.multi() ! panic("%{E.message}")
con.queue(.{ "DECRBY", "balance", 10 }) ! panic("%{E.message}")
let replies = con.exec() ! panic("%{E.message}")
if !isset(replies) : println("balance changed, try again")
```

`exec` returns null when a watched key changed, which is how a transaction that has to be
retried is told apart from one that ran. `con.transaction(fn)` wraps `MULTI`/`EXEC` with
automatic `DISCARD` on error, and `con.watch_transaction(keys, fn)` retries optimistic-lock
conflicts automatically.

## Scripts and Functions

```rust
global take_token: redis.Script (redis.Script.new("
    local left = tonumber(redis.call('GET', KEYS[1]) or ARGV[1])
    if left <= 0 then return 0 end
    redis.call('DECR', KEYS[1])
    return left
"))

let left = take_token.run(con, .{ "tokens" }, .{ "10" }) ! panic("%{E.message}")
```

A `Script` sends its body once and runs it by SHA-1 afterwards (`run` / `run_ro`), and sends it
again by itself when the server has forgotten it. Redis 7.0+ Functions are supported via
`function_load`, `function_list`, `function_delete`, `function_flush`, `fcall`, and `fcall_ro`.

## Publish and subscribe

```rust
let listener = redis.connect("127.0.0.1", 6379) ! panic("%{E.message}")
listener.subscribe(.{ "news" }) ! panic("%{E.message}")
while true {
    let message = listener.next_message(1000) ! break
    if !isset(message) : continue   // nothing within a second
    println(message.channel + ": " + message.data)
}
```

`psubscribe` subscribes to patterns such as `jobs.*`, and the message then also carries the
pattern that matched. `ssubscribe`, `sunsubscribe`, and `spublish` support Redis 7.0+ sharded
pub/sub (`smessage`). `pubsub_channels`, `pubsub_numsub`, `pubsub_numpat`,
`pubsub_shardchannels`, and `pubsub_shardnumsub` inspect active subscriptions. On RESP2 a
subscribed connection only accepts subscribe, unsubscribe and ping commands (including
`con.ping()`), so publish from a second connection; RESP3 has no such restriction.

On RESP3, `client_tracking_on` / `client_tracking_off` / `client_caching` enable server-assisted
client-side caching, with invalidations read via `poll_invalidations`, `next_invalidation`, or
raw `next_push`.

## Data types

Full typed command sets are included for Strings (`set_options`, `set_get`, `getrange`,
`setrange`, `mget`/`mset`/`msetnx`), Keys (`copy_key`, `touch`, `dump`, `restore`,
`memory_usage`), Hashes (`hget`/`hset`, `hrandfield`, `hexpire`/`httl`/`hpersist`), Lists
(`lpush`/`rpush`, `lmove`/`blmove`, `lpos`, `linsert`), Sets (`sadd`, `sinter`/`sunion`/`sdiff`,
`sintercard`), Sorted Sets (`zadd` with `nx`/`xx`/`gt`/`lt`/`ch`, `zrange*`, `bzpopmin`/`bzpopmax`,
`zunion*`/`zinter*`/`zdiff*`), Streams (`xadd`, `xread*`, `xgroup_*`, `xpending*`, `xclaim`,
`xautoclaim`, `xinfo_*`), Bitmaps (`setbit`, `getbit`, `bitcount`, `bitpos`, `bitop`),
HyperLogLog (`pfadd`, `pfcount`, `pfmerge`), and Geospatial (`geoadd`, `geodist`, `geopos`,
`geohash`, `geosearch`, `geosearchstore`), plus Server/Client/ACL helpers (`info`, `echo`,
`client_*`, `acl_*`, `role`, `wait_replicas`).

## Streams

```rust
con.xadd("events", .{ "type" => "signup", "user" => "ada" }) ! panic("%{E.message}")

// Read what is added from now on, waiting up to two seconds at a time
let last = "$"
while true {
    let results = con.xread(.{ "events" => last }, 100, 2000) ! break
    each results as result {
        each result.entries as entry {
            println(entry.id + " " + (entry.fields.get("type") !? ""))
            last = entry.id
        }
    }
}
```

With a consumer group, every entry goes to one consumer and stays pending until it is
acknowledged, so that the work of a consumer that died can be picked up by another:

```rust
con.xgroup_create("jobs", "workers", "0") ! panic("%{E.message}")
let results = con.xreadgroup("workers", "worker-1", .{ "jobs" => ">" }, 10, 5000) ! panic("%{E.message}")
each results as result {
    each result.entries as entry {
        handle(entry.fields)
        con.xack("jobs", "workers", .{ entry.id }) ! panic("%{E.message}")
    }
}

let pending = con.xpending("jobs", "workers") ! panic("%{E.message}")   // who still owes what
let stuck = con.xpending_range("jobs", "workers", "-", "+", 10) ! panic("%{E.message}")
con.xclaim("jobs", "workers", "worker-2", 60000, .{ stuck_id }) ! panic("%{E.message}")
let claimed = con.xautoclaim("jobs", "workers", "worker-2", 60000) ! panic("%{E.message}") // Redis 6.2+
```

`xadd(key, fields, "*", maxlen)` and `xtrim` / `xtrim_minid` trim streams so they do not grow
without end.

## Walking the keyspace

`keys("user:*")` blocks the server while it walks every key. On a database that is in use,
scan instead:

```rust
let keys = con.scan_iter("session:*")
while true {
    let key = keys.next() ! panic("%{E.message}")
    if !isset(key) : break
    con.del(key) ! panic("%{E.message}")
}
```

`sscan_iter`, `hscan_iter`, and `zscan_iter` walk sets, hashes, and sorted sets a page at a time;
`sscan`, `hscan`, and `zscan` read a single page.

## Version notes

Core commands work on every Redis and Valkey version. A few newer commands require a recent
server:

- **Redis 6.2+**: `copy_key`, `getdel`, `getex`, `set_get`, `set_options` (`EXAT`/`PXAT`/`GET`),
  `hrandfield*`, `lmove`, `blmove`, `lpop_many`, `rpop_many`, `smismember`, `zmscore`,
  `zadd(..., gt/lt)`, `zrange(..., reverse: true)`, `zrangestore`, `zrandmember*`, `zunion`,
  `zinter`, `zdiff*`, `geosearch`, `geosearchstore`, `xadd(..., nomkstream: true)`,
  `xgroup_createconsumer`, `xautoclaim`, `xtrim_minid`, and `xpending_range` with `min_idle_ms`.
- **Redis 7.0+**: `expire`/`pexpire`/`expire_at`/`pexpire_at` `nx`/`xx`/`gt`/`lt` condition
  flags, `expire_time`, `pexpire_time`, `sintercard`, `bitcount`/`bitpos` `by_bit`, `eval_ro`,
  `evalsha_ro`, Redis Functions (`function_*`, `fcall`, `fcall_ro`), and sharded pub/sub
  (`spublish`, `ssubscribe`, `sunsubscribe`, `pubsub_shard*`).
- **Redis 7.4+**: hash field expiration (`hexpire`, `hpexpire`, `hexpire_at`, `hpexpire_at`,
  `httl`, `hpttl`, `hpersist`).

## Errors

Every method throws `redis.Error`:

| variant | when |
| --- | --- |
| `connect` | the connection could not be opened, or reading and writing failed |
| `tls` | the TLS handshake failed, or its settings could not be used |
| `auth` | the credentials were rejected, or none were given where they are needed |
| `server` | the server answered with an error; `error_code` holds its first word |
| `cluster` | the keys of a command are in different slots, a redirect or retry was given up on, or a `Connection` met a cluster answer |
| `protocol` | the server sent bytes this package did not expect, or a parser limit was exceeded |
| `timeout` | a read or write ran past the timeout, or the pool wait timed out |
| `type` | the reply had another shape than the called method expects, or exceeded a fixed `get_in` buffer |
| `closed` | the connection or pool is closed |

## Development

`make server` starts the Redis servers in docker: a plain one on 6399, one that only accepts TLS
on 6400 with a self-signed certificate it generates, one on 6404 that also wants a client
certificate signed by a test CA it generates, a primary on 6401 with a replica on 6402 and a
sentinel on 6403 watching them, and a cluster of three primaries with a replica each on
7101-7106. `make server-down` removes them again. `make test` runs the suite against all of
it, using database 9 outside the cluster.

`REDIS_FAILOVER_TEST=1 make test` also stops the primary and waits for the sentinel to promote
the replica, which takes a few seconds; it puts the node back afterwards. `make example` builds and runs the
example, `make lint` checks the sources and `make docs` regenerates the API documentation.
Override the compiler with `make vc=/path/to/valk test`.

## Not supported

- A `Connection` talks to one server and does not follow cluster redirects; it throws `cluster`
  with the word the server used in `error_code`. Use `connect_cluster` for a cluster.
- On a cluster: `MULTI`, `WATCH` and subscriptions only through `connection_for`, so a
  transaction cannot span slots; `SELECT` does not exist there; and a command with keys in other
  places than this package knows (most module commands) is routed by its first argument.

## License

[MIT](LICENSE).
