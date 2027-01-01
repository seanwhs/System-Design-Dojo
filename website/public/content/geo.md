# Geospatial systems

> Location queries look like text search with a twist: the space is continuous and neighbours matter.

## Representing location
Latitude and longitude as two floats is the base format. Four decimal places is about 11 metres; five is about 1.1 metres, finer than consumer GPS is reliable anyway. Indexing needs discrete cells:
| Scheme | Shape | Used by |
|---|---|---|
| Geohash | Nested rectangles with a base32 prefix | Simple prefix queries |
| S2 | Hierarchical cells on a sphere | Global matching and covering |
| H3 | Hexagons at 16 resolutions | Density and aggregation work |
Hexagons make neighbour distances uniform, which keeps density and flow maths cleaner than squares.

<div class="deep">

### Deep dive: cell edges lie
Two riders 30 metres apart can fall into different geohash cells because a boundary runs between them. Any cell-based search must also query the neighbouring cells, or it silently misses people. Encode this once in a helper: take the target cell, add its eight neighbours at the same level, then filter candidates by real distance afterwards.
</div>

## Spatial indexes
| Structure | Stores best | Where |
|---|---|---|
| R-tree | Polygons and overlapping shapes | PostGIS and spatial databases |
| Geohash prefix | Points in rectangular areas | Any B-tree, MySQL, DynamoDB |
| S2 or H3 cells | Points at a fixed level | Redis sets, in-memory tables |
A geohash index is just a string index: `WHERE geohash LIKE 'u09%'` uses the B-tree like any other prefix. An R-tree understands rectangles and polygons natively and answers "which regions contain this point" without enumerating every zone.

## Radius and nearest queries
```mermaid
flowchart LR
  Q[Point and radius] --> C[Covering cells plus neighbours] --> I[Index lookup by prefix] --> F[Filter by exact distance] --> S[Sort and limit]
```
A nearest-neighbour search expands rings outward: check the inner ring, and only widen it if the best candidate so far could be beaten from farther away. That is why a well-indexed "five nearest drivers" touches a few hundred rows rather than a whole city table.

## Sizing a fleet
Worked numbers for ride-hailing:
| Item | Number |
|---|---|
| Drivers | 10,000 active |
| Ping rate | One every 3 seconds |
| Inbound | About 3,300 pings per second |
| Payload | About 200 bytes, under 1 MB per second |
| Memory store | Last position per driver, about 2 MB |
| Persisted writes | Every 30 seconds, about 330 writes per second |
Keep the hot position in memory and flush on a timer; treat raw pings as rebuildable. Persisting every ping means 3,300 writes per second for history nobody queries.

## Hot cells
A city centre or airport cell can see 20 times the average load. Fixes in order: serve the hottest cells from memory, shard by cell ID so hot cells land on their own partitions, then split cells past a threshold, say 50,000 points or 5,000 lookups per minute. Splitting changes keys, so plan the re-key as a migration with expand and contract, as in [migrations](#/migrations).

## Geofencing and hysteresis
A geofence turns positions into enter and leave events. The failure mode is flapping: GPS drift walks a driver across the boundary every few seconds, firing dozens of events. Add hysteresis: require a 100-metre buffer outside the fence before declaring "left", or two consecutive samples inside before "entered". Event volume usually drops by an order of magnitude.

## Tiles and routes
Map tiles form a pyramid: zoom 0 is one tile for the world and each level has four times as many, so a zoom-15 city view needs a few thousand tiles. Route engines run on a graph of road segments, with techniques like contraction hierarchies answering cross-country routes in milliseconds. Your job is usually caching popular routes and off-peak precomputation, not building the engine.

## Location privacy
Location is personal data. Truncate stored coordinates to the precision the feature needs, keep raw traces only while support or tuning requires them, and never expose exact home locations through shared endpoints. See [privacy](#/privacy) for retention and erasure.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Find drivers within 2 km | Geohash prefix plus distance filter | Neighbour cells must be searched |
| Delivery zones as polygons | R-tree point-in-polygon | Heavier index upkeep |
| Surge pricing by area | H3 density aggregation | Resolution choice changes results |
| Courier near a warehouse fence | Geofence with hysteresis | Enter events are slightly delayed |
| Offline maps in an app | City tile packs | Storage on the device |

## Dojo card
- **Mental model:** Cells make continuous space indexable.
- **Estimation rule:** Ping rate = fleet size / ping interval.
- **Trade-off:** Precision vs storage and privacy.
- **Illustrative failure and fix:** A radius search missed drivers across a cell edge. Always search neighbour cells.
