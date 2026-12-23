# Core development requirement — 2026-12-23
Owner approved AMP Aero-style hierarchical disassembly as current core priority, not deferred ACC work. Reference: five owner-provided AMP Aero screenshots versus current HPC screenshot.
- Support Assembled / Modules / Assemblies / Parts levels, continuous reversible interpolation and individual selection.
- Use real part geometry and parent-child assembly hierarchy, local transforms, axial/radial/local disassembly vectors; preserve assembled positions and mechanical relationships. Avoid merely pulling large groups apart.
- HPC pilot: rotor stages, disks, blades, stator assemblies, cases, VSV rings/levers, shafts, seals and fasteners where verified. Do not invent geometry or imply maintenance sequence.
- Highlight selected module and retain other modules as optional transparent spatial context.
- Validate assembled and exploded views from multiple angles, geometry fidelity, reversible transforms, desktop/mobile clarity and performance; compare against reference behavior without copying proprietary assets. Preserve current core rendering/geometry priorities and defer ACC expansion until later.
- Documentation only; no model changes in this commit.

- Add Booster (LPC) as a separately selectable module in the engine hierarchy, with independent assembled/exploded views and verified rotor/stator stages, interfaces and fan/LP shaft relationships. Apply the same four-level disassembly standards; preserve existing geometry and avoid duplicate parts.
