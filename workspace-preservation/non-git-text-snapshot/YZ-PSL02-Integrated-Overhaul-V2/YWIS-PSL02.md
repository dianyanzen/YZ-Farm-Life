# YZ Water Infrastructure System | PSL-02 design review

Baseline: 5bd896744b8daa3b5d725f10c731a68c127c4b4e. Design status: REVIEW_REQUIRED. This document extends World Infrastructure V4 for the PSL-02 pilot.

## Supply, access and drainage

Select river intake with screened pump and tank storage as the concept to validate. The west-bank local road separates the river from the farm. Reserve an underground crossing concept and verify utilities, cover, maintenance access and setbacks before fixing its alignment. Retain the faucet at (10,12), tank at (10,13), and their access points (9,12) and (9,13). Retain all 48 plots: A starts at (2,8), 8 by 3, and B at (2,12), 6 by 4. Keep the y=11 work aisle unobstructed. Preserve river continuity and the STRUCT-004 crossing.

Supply chain: river -> screened intake -> pump -> buried pipe -> tank -> separate distribution valve -> branches A and B. A separate tank branch feeds the watering-can faucet. Drainage chain: plot excess -> drain -> settlement and infiltration -> controlled outlet only if justified. Keep clean water and poultry/compost runoff separate. River water is for irrigation subject to water-quality review. Rain harvesting is a supplementary candidate. Keep the story sluice separate.

Require surveyed or explicitly authored relative levels before selecting gravity distribution: minimum operating tank water level above the outlet and delivery points after losses, and drains below the beds with a verified discharge or infiltration destination. Pump head, usable capacity, source yield, water quality, flood levels, road crossing, setbacks and outlet are unresolved. North on the map has no elevation meaning.

## Gameplay compatibility and acceptance

Keep the existing faucet behavior and save format during design. In a later isolated Lab candidate, opening the distribution valve releases available water only to connected beds once it reaches them. Closing stops new flow and retains moisture. Empty storage stops irrigation. Test replenishment, manual watering, and independent river/sluice behavior. Preserve all 48 reachable plots and the current approaches. Check dry/wet transitions and no road flooding or blocked routes on desktop and mobile.

W01/W02 reuse existing tank and faucet. W03–W13 remain planning items: stand, pump, intake, screen, pipe/fittings, separate open/closed valve assets, dry/wet channels, drain and settlement basin. W14 outlet is conditional. Define placement and ownership before creating separate runtime assets.

The source audit verifies the current faucet toggle, all 48 plots and both service approaches in layout-evidence.json. Hydraulic verification, new gameplay and deployment are pending. Pause further environmental asset production for this network until the design constraints are resolved.
