
## URL: 

## User

Please create a game or simulation which summarises the content from
this document. Make the game have similar graphical user experience to
this: https://nikolays.github.io/PGSimCity/

## Assistant

That would make an excellent interactive simulation. The material
naturally maps to a city-building/resource-management game like
**PGSimCity**, where the player learns by balancing throughput,
hotspots, latency, and query performance instead of just reading text.

### Game concept

**Title:** **Partitionopolis**

**Genre** - Interactive systems simulation - Resource management -
Educational sandbox

**Goal**

Build a distributed database that survives increasing traffic while
maintaining low latency and avoiding hotspots.

Instead of zoning houses and factories, you place: - Database nodes -
Partitions - Replicas - Routers - Clients

Traffic appears continuously and your design determines whether the
system succeeds.

------------------------------------------------------------------------

# Visual style

Very similar to PGSimCity:

-   Dark background
-   Clean vector graphics
-   Smooth animations
-   Floating request packets
-   Minimal UI
-   Speed controls (1x, 2x, 5x)
-   Pause/Step
-   Live graphs

Example layout:

``` text
+-----------------------------------------------------------+
| Throughput   Latency   Hotspots   CPU   Replication Delay |
+-----------------------------------------------------------+

                 CLIENTS

          ● ● ● ● ● ● ● ●

               │
               ▼

         Load Balancer

               │

  +---------+---------+---------+---------+

 Node A     Node B    Node C    Node D

 [P1]       [P2]      [P3]      [P4]
 [Leader]   [Leader]  [Leader]  [Leader]

 [Follower] [Follower][Follower][Follower]

  +---------+---------+---------+---------+

Traffic packets animate continuously.
```

------------------------------------------------------------------------

# Gameplay progression

## Level 1 --- One node

The player has:

``` text
Node A

100 requests/sec
```

Everything is green.

Tutorial:

> "A single node works fine until traffic grows."

Traffic slider increases.

Node overheats.

Red warning:

🔥 Bottleneck

------------------------------------------------------------------------

## Level 2 --- Add more nodes

The player buys:

``` text
Node B
Node C
Node D
```

Problem:

Nothing improves because every request still goes to Node A.

Lesson:

More hardware alone doesn't help.

Need partitioning.

------------------------------------------------------------------------

# Level 3 --- Partitioning

Player splits data into:

``` text
Partition 1

Partition 2

Partition 3

Partition 4
```

Traffic now spreads.

Animation:

Packets travel to different nodes.

Throughput doubles.

Reward:

+Scalability

------------------------------------------------------------------------

# Level 4 --- Key-range partitioning

The player chooses:

``` text
A-F

G-M

N-S

T-Z
```

Animated keys move into partitions.

Everything works.

Then a surprise event occurs.

### Surprise event

Incoming workload:

``` text
Today's sensor data

10:01

10:02

10:03

10:04
...
```

Every request lands in today's partition.

Animation:

One node glows bright red.

Others idle.

Exactly matching the textbook hotspot example.

Popup:

> Hotspot detected!

Player sees:

``` text
Node A

██████████

Node B

█

Node C

█

Node D

█
```

------------------------------------------------------------------------

# Level 5 --- Hash partitioning

New tool unlocked:

``` text
Hash(key)
```

Player flips a switch.

Animation:

``` text
Timestamp

↓

Hash()

↓

random partitions
```

Packets scatter across the cluster.

Every node becomes equally busy.

Graphs flatten.

Lesson:

Hashing balances load.

------------------------------------------------------------------------

# Level 6 --- Range query challenge

User receives mission:

``` text
Find all events

between

10:00

and

11:00
```

With key ranges:

``` text
One partition queried.

Fast.
```

With hashing:

The request is sent to every partition:

``` text
Node A
Node B
Node C
Node D
```

Animation:

Broadcast.

Latency increases.

Lesson:

Hashing destroys locality.

------------------------------------------------------------------------

# Level 7 --- Choose strategy

Every workload changes.

### Social media

``` text
Load:

Millions of users

Mostly individual lookups
```

Best:

Hashing

### Time-series database

``` text
Temperature readings
```

Need:

Range scans

Best:

Key ranges

### Logging system

Today's logs only.

Player discovers hotspots.

Needs a better schema.

------------------------------------------------------------------------

# Level 8 --- Composite keys

Player designs:

``` text
(sensor_id,
 timestamp)
```

Visual:

Instead of:

``` text
Today

↓

single node
```

it becomes:

``` text
Sensor A → Node 1

Sensor B → Node 2

Sensor C → Node 3
```

Within each node:

``` text
timestamps stay sorted.
```

Player sees:

Balanced writes

AND

Fast per-sensor range scans.

Exactly the Cassandra compromise.

------------------------------------------------------------------------

# Level 9 --- Replication

Player now enables:

``` text
Replication factor = 3
```

Each partition gains:

-   Leader
-   Followers

Animated arrows continuously stream updates.

If a node fails:

``` text
💥 Node 2 crashed
```

A follower becomes leader.

Traffic resumes.

------------------------------------------------------------------------

# Random disasters

Like SimCity.

Examples:

🔥 Hotspot

🌩 Traffic spike

💾 Disk full

⚡ Node failure

📈 Viral event

📊 Huge range query

Player responds by changing:

-   partitioning
-   replication
-   keys
-   adding nodes

------------------------------------------------------------------------

# Live metrics

Top bar:

``` text
Throughput

██████████

Latency

███

CPU

██████

Skew

█

Replication lag

██
```

------------------------------------------------------------------------

# Animations

Requests become little glowing circles.

Color:

-   Blue --- Read
-   Green --- Write
-   Yellow --- Replication
-   Red --- Failed

They visibly travel through the cluster.

------------------------------------------------------------------------

# Learning mode

Rather than long text, each mechanic unlocks with one sentence.

> "Range partitioning preserves ordering."

Player immediately observes it.

Then:

> "Now try a range query."

or:

> "Hashing distributes writes."

Player immediately sees even load.

The simulation teaches through experimentation.

------------------------------------------------------------------------

# Sandbox mode

Once the tutorial is complete, players can freely configure:

-   Number of nodes
-   Number of partitions
-   Replication factor
-   Workload (social media, sensors, logs, e-commerce)
-   Partitioning strategy (range vs. hash)
-   Key schema (timestamp, user_id, sensor_id, compound keys)
-   Failure rates
-   Traffic intensity
-   Read/write ratio

The objective becomes optimizing for throughput, latency, resilience,
and cost while observing the real-time consequences of each design
decision.

## Technology stack

A web implementation close to PGSimCity's feel could use:

-   **React** or **Svelte** for the UI
-   **PixiJS** (recommended) or HTML5 Canvas for high-performance
    animated packet movement
-   A deterministic simulation loop (e.g., 60 FPS with fixed time steps)
-   SVG or vector-style node rendering with animated edges
-   Lightweight state management to update metrics, routing, and
    replication in real time

The result would feel less like reading a chapter and more like managing
a living distributed system, allowing players to discover concepts such
as skew, hotspots, range partitioning, hash partitioning, compound keys,
and replication by observing their effects directly.

------------------------------------------------------------------------

## User

Export this chat to a .md file
