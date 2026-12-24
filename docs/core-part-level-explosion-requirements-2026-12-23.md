# Core development requirement — 2026-12-23
Owner approved AMP Aero-style hierarchical disassembly as current core priority, not deferred ACC work. Reference: five owner-provided AMP Aero screenshots versus current HPC screenshot.
- Support Assembled / Modules / Assemblies / Parts levels, continuous reversible interpolation and individual selection.
- Use real part geometry and parent-child assembly hierarchy, local transforms, axial/radial/local disassembly vectors; preserve assembled positions and mechanical relationships. Avoid merely pulling large groups apart.
- HPC pilot: rotor stages, disks, blades, stator assemblies, cases, VSV rings/levers, shafts, seals and fasteners where verified. Do not invent geometry or imply maintenance sequence.
- Highlight selected module and retain other modules as optional transparent spatial context.
- Validate assembled and exploded views from multiple angles, geometry fidelity, reversible transforms, desktop/mobile clarity and performance; compare against reference behavior without copying proprietary assets. Preserve current core rendering/geometry priorities and defer ACC expansion until later.
- Documentation only; no model changes in this commit.

- Add Booster (LPC) as a separately selectable module in the engine hierarchy, with independent assembled/exploded views and verified rotor/stator stages, interfaces and fan/LP shaft relationships. Apply the same four-level disassembly standards; preserve existing geometry and avoid duplicate parts.

## Booster and Fan Frame scope refinement
Owner screenshot reference: AMP Aero ATA 72-23, Booster (LP compressor) and fan frame. Visible assemblies: booster case/IGV (108 IGVs); stage 2 (74 blades/136 vanes); stage 3 (78/136); stage 4 (74/136); booster spool (LLP); VBV (12 doors, unison ring, 2 actuators); fan frame outer ring; fan frame (12 struts). Ninth assembly not visible. Counts and LLP designation are reference claims only, verify applicable technical data before implementation. Include independently selectable assemblies and hierarchical disassembly; retain existing geometry and avoid duplicates.

## Synchronized selection and visibility (owner request)
Bidirectional Module/Assembly/Part tree, 3D picking and detail panel synchronization. Selected geometry opaque/highlighted; rest of engine ghosted, preserving spatial context. Hover name; right-click directly hides picked individual part (not entire parent), cumulative hiding, undo and restore all; mobile long press alternative. Solo, pull out, drag and reset; maintain camera controls and stable IDs, instance-level picking/visibility, reversible transforms. Test desktop/mobile and performance. Reference ten navigation groups: Fan, Booster/Fan Frame, HPC, Combustor, HPT, LPT, TRF, Accessory Drive, Externals, Engine Mounts. Map existing hierarchy without duplicate geometry; verify quantities, PNs and LLP flags. Core interaction now, detailed accessories/externals/mounts later. Documentation only.

- Removed Parts panel: list each hidden instance by stable ID, name, parent and ordinal; show count, restore any individual in arbitrary order or restore all. Preserve camera, explosion progress and unrelated visibility states; restore at current assembly transform. Test repeated hide/restore of individual blades and vanes.


Owner-approved priority revision (2026-12-23): P0 module index, assembly/part hierarchy, reversible multilevel explosion and synchronized individual picking/hide/restore. P1 reduce unintended intersections and correct assembly relationships; modestly supplement important externals, not exhaustive piping. P2 defer further broad geometry/rendering polish; preserve current quality and fix regressions. Detailed ACC/accessories remain later. This supersedes earlier geometry-first scheduling.

## 2026-12-24 owner-approved P0 interaction defects
- Fan isolation leaves model tiny: fit camera to visible selected Module/Assembly/Part bounds and usable viewport, center it, restore parent framing on navigation. Test mobile and desktop.
- Booster selection leaves opaque engine overlapping displaced geometry: default module isolation for all modules, optional explicitly enabled ghosted whole-engine context; selected part opaque, relevant peers ghosted. Audit duplicate geometry, parent/child visibility and transforms. No overlapping original and exploded copies. Restore full engine on return.
- Unify top Explosion entry and lower four-level controls into one state machine; lower controls appear as contextual controls, not independent mode. Synchronize levels, slider, reset and exit; verify reversible transitions and navigation. These three P0 defects precede further part expansion; retain existing picking/hide/restore requirements. Test Fan, Booster, HPC and all modules, mobile/desktop, online/offline release parity. Screenshot observations only; root causes require code inspection. Preserve fixed preview URL and main development branch. Documentation only.

## 2026-12-24 latest owner-approved scheduling revision (supersedes earlier index-first and ACC-later scheduling)
1. Fix the three P0 interaction defects above first.
2. Complete ACC/accessory drive and associated accessories.
3. Complete front/rear engine mounts.
4. Complete Electrical: harnesses, sensors, connectors and relevant interfaces.
5. Supplement important externals and piping, correct unintended intersections.
6. Consolidate Module/Assembly/Part navigation and index UI after geometry scope is complete.
7. Finish part-level reversible explosion, picking, ghosting, hide/restore and visual polish.
8. Validate performance and release online and offline packages.
Maintain stable part IDs, parent-child assembly relationships, module ownership and local transforms during every modeling stage; defer index UI reorganization, not underlying data integrity. Preserve existing working interactions and fix regressions. Verify technical data and flag unverified geometry. No change to fixed preview URL or main development line. This is a scheduling/documentation update only.
