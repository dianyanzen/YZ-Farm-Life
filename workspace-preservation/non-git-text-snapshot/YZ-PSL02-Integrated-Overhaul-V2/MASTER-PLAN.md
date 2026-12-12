# PSL-02 Integrated World Overhaul V2

Scope: the existing 1920 × 960 World V2 review, 48 × 24 tiles, with 48 productive plots. Baseline: Git and deployed Lab at `5bd896744b8daa3b5d725f10c731a68c127c4b4e`. The landscape, routes, services and simulation follow one spatial order: residential and productive west bank, the Cikapundung corridor, and the social and animal-service east bank, joined by the existing south crossing. Keep the 25-degree game view, Yanzen's black-pangsi identity, NPC identities, portal commitments and save contracts.

## Composition and delivery order

Use Visual Master Reference V2 for materials, edge planting, shadows, and open paths. Use the full runtime overview for placement only. Darker, denser edge groups taper toward the openings and the route. Keep walking paths legible and productive areas visibly distinct. Treat the owner's density ranges as shot-review guidance. Vegetation canopies can frame walkable space, with solid anchors confined to their existing footprints or clearly blocked ground. Keep runoff and animal service visually separated from clean water and social space.

| Zone | Current layout and reuse | Integrated direction and acceptance |
|---|---|---|
| Z01 House | House [1,1,5,3], layered bamboo art, pot and west banana | Build layered perimeter planting and visual footing, preserve [3,4] doorway clearance. |
| Z02 Shed | [10,1,3,3], existing woodpile and nursery at [15,1] | Make a dry work apron by the shed. Preserve [11,4] and [15,2] access. |
| Z03 Farmland | Two beds [2,8,8,3] and [2,12,6,4], 24 plots each | Keep all 48 plots and aisle at y=11. Gradually replace temporary crop/soil art with independently owned dry, tilled, wet and growth states. |
| Z04 Main road | R01 at y=.86, existing asphalt and crossing finish | Keep continuous width, portals and centerline. Use asphalt and readable curb breaks near junctions. |
| Z05 Local road | Two narrow dry west-bank approaches at x=.4 ports | Distinguish the smaller lanes by surface treatment. Keep their same-bank alignment and shared R01 junction. |
| Z06 Footpaths | Two shovel-worn, stepping-stone approaches already drawn near house and shed | Tie thresholds and the farm service aisle together with flush wear and steps. Keep the approaches and all walkable routes unobstructed. |
| Z07 Irrigation | Existing faucet [10,12], tank [10,13], toy wet-state toggle | Reserve a plausible intake–distribution–drainage route for review. Keep the current mechanic until source, grade, outfall and separation from livestock runoff are established. |
| Z08 River | Existing CIK curve, painted water, mostly static surface | Add readable water motion within the existing river mask. Retain north/south seams. Treat fishing access as a later interaction review. |
| Z09 Bridge | STRUCT-004 deck at y=.86 connects the two banks | Ground the deck and abutments visually, preserve width, road approach and collision. Retain STRUCT-059/060 pending dependency, terrain and owner review. |
| Z10 Banks | Existing bank material and west-bank rock | Group plants and stones around bank edges while respecting the envelope and road approach. |
| Z11 Warung | Existing Sunda façade, service, benches and table, approachable from [33,7] | Create a shaded and readable social edge around the existing seating without changing approach targets. |
| Z12 Animal service | Existing coop, feeder and compost | Give service apron a dry visual character. Preserve [37,15], [40,14], [43,16]. Future livestock operation and manure control require review. |
| Z13 Green space | Existing banana and east shade trees plus the western yard tree | Use existing ground anchors and canopy hierarchy. Give open play space breathing room. |
| Z14 Boundaries | Closed edge cells and defined corridor interfaces | Use sparse visual framing at exits and dense planting at closed edges. Keep all portal coordinates and locked states. |
| Z15 Living World | Existing seeded plants, butterflies, breeze and reduced motion | Add river motion before expanding wildlife or scenery animation. Continue to use existing frame timing and viewport controls. |

Batch order: whole-world art master and spatial audit, surface hierarchy, water/bank visual work, crossing approach, residence and productive west bank, community and animal-service east bank, then integrated lighting and living-world refinement. Record before/after desktop and mobile for every completed zone. Source masters remain separate from runtime; prepare one asset per owner, variant, or animation frame and validate hashes, scale, alpha and anchors through existing tools. Tester promotion needs scoped QA and owner approval for the new artwork.

## Infrastructure evidence and limits

The pinned current game core verifies 48 reachable plots, 13 reachable interaction targets, 19 clear footprints, a single tested west-to-warung crossing route through the bridge, and intact locked boundaries. Both local-road centerlines clear the provisional gameplay water envelope in the sampled analysis. These checks cover the fictional game geometry. Intake and outfall, pump/gravity choice, ground elevation, drainage, flood/setback, bridge grades and structural feasibility remain REVIEW_REQUIRED. Preserve the retained crossing and both candidate structure records. Treat seams with adjacent RW as interface checks only.

Server 7 execution requires a configured origin. The current runtime evidence remains local unless the native worker is available.

