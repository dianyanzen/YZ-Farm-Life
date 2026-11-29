# City Geometry V2 — city-scale curve refinement

User requested natural road/river shapes at city scale, Google Maps as visual comparator. Google Maps external link: https://www.google.com/maps/search/?api=1&query=Bandung%2C%20Indonesia ; OSM https://www.openstreetmap.org/#map=12/-6.92/107.62 . No Google geometry copied or traced, no live Google Maps visual QA. OSM stored partial source, attribution https://www.openstreetmap.org/copyright and ODbL. Actual citywide source acquisition/route relocation remains outstanding, especially R09 north detour and Antapani. This is a geometry-only candidate, not final geographic alignment.

Global curvature optimization uses shared seam variables and junction nodes; fixed playable-road ports and locked V1 water ports, no grid or topology changes. Cubic controls are constrained inside the owning scene, continuous tangents at nondegenerate seams. Curvature metrics are internal design metrics, not geographic accuracy. Candidate road-water co-location count unchanged, no bridge validation.

[
  {
    "network": "road",
    "objective_before": 307.9814692,
    "objective_after": 64.981456,
    "turn_degrees_before": 30673.3496803,
    "turn_degrees_after": 4182.7272636,
    "length_grid_before": 392.2263755,
    "length_grid_after": 310.3453359,
    "source_covered_routes": 7
  },
  {
    "network": "water",
    "objective_before": 145.9890653,
    "objective_after": 48.6056086,
    "turn_degrees_before": 30627.6554139,
    "turn_degrees_after": 2180.6954369,
    "length_grid_before": 359.9206826,
    "length_grid_after": 280.6391903,
    "source_covered_routes": 4
  }
]

{
  "seams_checked": 669,
  "tangent_checks": 669,
  "zero_tangent_seams": 0,
  "grid_preserved": true,
  "topology_preserved": true,
  "locked_ports_preserved": true,
  "curve_bounds_pass": true,
  "junctions_pass": true,
  "browser": "NOT_RUN",
  "runtime": "NOT_RUN"
}

Executed isolated JS positive and 3 negative tests; HTML embedded payload checked. Browser, Node CLI, runtime, visual approval and deploy NOT RUN.
