# valk-redis

Pure-Valk RESP2/RESP3 client for Redis and Valkey with zero C dependencies — supporting standalone connections, coroutine-aware pools, Sentinel failover, and 16,384-slot Cluster routing over TCP, TLS/mTLS, and Unix sockets.

**[Documentation](https://0xlorenz.github.io/valk-redis/) · [Commands & Pools](https://0xlorenz.github.io/valk-redis/commands.html) · [Pub/Sub & Cluster](https://0xlorenz.github.io/valk-redis/distributed.html) · [API Reference](docs/api.md)**

## Install

Requires Valk 0.12.0 or newer. Works with Redis and Valkey over RESP2 or RESP3, with no external libraries to link.

```sh
vman install github.com/0xlorenz/valk-redis
```

## Quick start

```rust
use redis

fn main() {
    let con = redis.connect("127.0.0.1", 6379) ! panic("Connect failed: %{E.message}")
    defer con.close()

    // Strings with TTL, counters, and hashes
    con.set("session:42", "active", 60) ! panic("%{E.message}")
    let state = con.get("session:42") ! panic("%{E.message}")     // ?String (null if missing)
    con.expire("session:42", 300) ! panic("%{E.message}")
    let visits = con.incr("visits") ! panic("%{E.message}")

    con.hset_many("user:1", .{ "name" => "Ada", "role" => "admin" }) ! panic("%{E.message}")
    let user = con.hgetall("user:1") ! panic("%{E.message}")      // Map[String]

    // Fallback for any command without a typed helper
    let ttl = con.run(.{ "TTL", "session:42" }) ! panic("%{E.message}")
    println("state=%{state ?? "missing"} visits=%{visits} ttl=%{ttl.to_int()}")
}
```

In concurrent services, borrow from a per-thread `Pool` and batch commands over a single round trip with a pipeline:

```rust
global cache: redis.Pool (redis.Pool.new(redis.Config { host: "127.0.0.1" }, 16))

let counts = cache.with[Array[int]](fn(con: redis.Connection) Array[int] !redis.Error {
    return con.pipeline().incr("hits:home").incr("hits:api").exec_ints() !>
}) ! panic("%{E.message}")
```

## Topologies & Features

| Area | Entry Point / APIs | Notes |
| :--- | :--- | :--- |
| **Standalone & TLS** | `connect`, `connect_url`, `connect_unix`, `connect_with` | `redis://`, `rediss://`, `unix://`, `redis+unix://`; ACL auth, TLS/mTLS, RESP2 & RESP3, DoS parser limits ([docs](https://0xlorenz.github.io/valk-redis/commands.html#connecting)) |
| **Connection Pools** | `Pool.new`, `pool.get` / `put`, `pool.with`, `pool.stats` | Per-thread coroutine-aware pool, idle/lifetime eviction, automatic dirty-connection cleanup ([docs](https://0xlorenz.github.io/valk-redis/commands.html#pools)) |
| **Pipelining, Tx & Lua** | `con.pipeline()`, `watch_transaction`, `Script`, `fcall` | Direct-decoded `exec_strings`/`exec_ints`/`exec_discard`, auto-retrying `WATCH`/`MULTI`/`EXEC`, SHA-cached Lua, Redis 7.0+ Functions ([docs](https://0xlorenz.github.io/valk-redis/commands.html#pipelining)) |
| **Zero-Copy & Streaming** | `set_bytes`, `get_into`, `get_in`, `set_stream`, `get_stream` | Byte-slice args, reusable/stack buffers, and O(64 KB) constant-memory streaming for multi-MB blobs ([docs](https://0xlorenz.github.io/valk-redis/commands.html#performance)) |
| **Pub/Sub & Tracking** | `subscribe`, `psubscribe`, `ssubscribe`, `client_tracking_on` | Standard, pattern, and Redis 7.0+ sharded Pub/Sub plus RESP3 client-side caching invalidations ([docs](https://0xlorenz.github.io/valk-redis/distributed.html#pubsub)) |
| **Streams & Scanning** | `xadd`, `xreadgroup`, `xack`, `xautoclaim`, `scan_iter` | Consumer groups, pending inspection/reclaiming, and incremental `SCAN`/`HSCAN`/`SSCAN`/`ZSCAN` iterators ([docs](https://0xlorenz.github.io/valk-redis/distributed.html#streams)) |
| **Sentinel HA** | `connect_sentinel`, `Pool.from_sentinel`, `sentinel_replicas` | Primary discovery verified with `ROLE`, automatic stale-connection eviction on failover ([docs](https://0xlorenz.github.io/valk-redis/distributed.html#sentinel)) |
| **Redis Cluster** | `connect_cluster`, `mget_batch`, `cluster.pipeline()` | 16,384-slot routing, `MOVED`/`ASK` redirects, `{hash_tag}` validation, replica reads, cross-slot batching ([docs](https://0xlorenz.github.io/valk-redis/distributed.html#cluster)) |

Full typed command suites cover Strings, Keys, Hashes (including Redis 7.4+ `HEXPIRE`), Lists, Sets, Sorted Sets, Streams, Bitmaps, HyperLogLog, Geospatial, and Server/ACL helpers — see the **[API Reference](docs/api.md)**.

## Development

`make server` starts the local Docker test stack (plain Redis, TLS/mTLS, primary/replica/sentinel, and a 6-node cluster).

```sh
make server       # Start local Docker Redis/Sentinel/Cluster test servers
make test         # Run the full test suite (REDIS_FAILOVER_TEST=1 for failover)
make lint         # Lint with --deny-warnings
make example      # Build and run the included example
make docs         # Regenerate docs/api.md and docs/api-full.md
make site-serve   # Preview docs locally at http://localhost:8000
make server-down  # Stop and remove Docker test containers
```

## License

[MIT](LICENSE).
