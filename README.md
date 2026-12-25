# valk-redis

Pure-Valk Redis client — RESP2/RESP3, connection pools, pipelining, Pub/Sub, Streams, Sentinel, and Cluster with zero external dependencies.

**[Documentation](https://0xlorenz.github.io/valk-redis/) · [Step-by-Step Guide](https://0xlorenz.github.io/valk-redis/tutorial.html) · [Recipes & Reference](https://0xlorenz.github.io/valk-redis/gallery.html) · [API Reference](docs/api.md)**

## Install

Requires Valk 0.12.0 or newer. Works with Redis and Valkey over RESP2 or RESP3, with or without TLS.

```sh
vman install github.com/0xlorenz/valk-redis
```

## Quick start

```rust
use redis

fn main() {
    let con = redis.connect("127.0.0.1", 6379) ! panic("Failed to connect: %{E.message}")
    defer con.close()

    // Strings and counters
    con.set("greeting", "hello", 60) ! panic("%{E.message}")     // 60-second TTL
    let greeting = con.get("greeting") ! panic("%{E.message}")   // null when missing
    let visits = con.incr("visits") ! panic("%{E.message}")

    // Hashes, lists, and sorted sets
    con.hset_many("user:1", .{ "name" => "Ada", "role" => "admin" }) ! panic("%{E.message}")
    let user = con.hgetall("user:1") ! panic("%{E.message}")     // Map[String]
    con.rpush("jobs", "send-mail") ! panic("%{E.message}")
    let job = con.blpop("jobs", 5) ! panic("%{E.message}")       // waits up to 5 seconds
    con.zadd("board", 30, "ada") ! panic("%{E.message}")
    let top = con.zrange_with_scores("board", 0, 9, true) ! panic("%{E.message}")

    // Anything without a dedicated helper
    con.run(.{ "SET", "visits", 1, "EX", 60 }) ! panic("%{E.message}")
    let ttl = con.run(.{ "TTL", "visits" }) ! panic("%{E.message}")
    println(ttl.to_int())
}
```

Ready to go deeper with pools, pipelines, Streams, Sentinel, or Cluster? Follow the **[Step-by-Step Guide](https://0xlorenz.github.io/valk-redis/tutorial.html)**.

## Highlights

- **RESP2 & RESP3 with TLS and Unix sockets** — Pure Valk over `valk.net` with URLs (`redis://`, `rediss://`, `unix://`, `redis+unix://`), ACL auth, TLS/mTLS, and configurable RESP parser DoS limits.
- **Complete typed command coverage** — Ergonomic methods for Strings, Keys, Hashes, Lists, Sets, Sorted Sets, Streams, Bitmaps, HyperLogLog, Geospatial, and Server/ACL helpers, plus `run()` for any command.
- **Connection pools & pipelining** — Per-thread coroutine-aware `Pool` with health checks, stats, and automatic dirty-connection eviction, plus single-round-trip pipelines with direct-decoded `exec_strings()`, `exec_ints()`, and `exec_discard()`.
- **Transactions, Lua scripts & Functions** — `WATCH`/`MULTI`/`EXEC` with `transaction()` and auto-retrying `watch_transaction()`, SHA-cached `Script`, and Redis 7.0+ Functions (`function_load`, `fcall`).
- **Pub/Sub, client-side caching & Streams** — Standard, pattern, and sharded Pub/Sub (`ssubscribe`/`spublish`), RESP3 tracking invalidations, and full consumer groups (`xreadgroup`, `xpending`, `xautoclaim`).
- **Sentinel & Cluster built in** — Automatic primary discovery and failover via `connect_sentinel` / `Pool.from_sentinel`, and slot-aware `Cluster` routing with `MOVED`/`ASK` redirects, pipelines, and cross-slot batching.

<details>
<summary><strong>High-performance &amp; streaming APIs</strong></summary>

Hot-path typed commands decode RESP directly without intermediate `Value` trees. For zero-copy byte slices, reusable/stack buffers, and O(64 KB) streaming I/O:

| Task | Ergonomic API | Zero-Copy / Streaming API |
| :--- | :--- | :--- |
| String writes &amp; reads | `con.set(k, v, ttl)`, `con.get(k)` | `con.set_bytes(k, slice, ttl)`, `con.get_bytes(k)` |
| Reusable / stack reads | `con.get(k)`, `con.hget(k, f)` | `con.get_into(k, buf)`, `con.hget_into(k, f, buf)`, `con.get_in(k, stack_buf)` |
| Multi-MB blobs | `con.set(k, blob)`, `con.get(k)` | `con.set_stream(k, reader, len, ttl)`, `con.get_stream(k, writer)` |
| Raw commands &amp; queues | `con.run(args)`, `con.queue(args)` | `con.run_bytes(slices)`, `con.queue_bytes(slices)` |
| Pipelined batches | `pipe.exec()` | `pipe.exec_strings()`, `pipe.exec_ints()`, `pipe.exec_discard()` |
| Cluster hash slots | `redis.key_slot(key)` | `redis.key_slot_bytes(slice)` |

```rust
let buf = ByteBuffer.new(4096)
if con.get_into("blob:1", buf) ! panic("%{E.message}") { /* reuse buf */ }

// O(64 KB) constant-memory streaming via io.Reader / io.Writer
con.set_stream("video:1", file_reader, total_bytes, 3600) ! panic("%{E.message}")
let written = con.get_stream("video:1", file_writer) ! panic("%{E.message}")
```

</details>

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
