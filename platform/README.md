# Cell Therapy Circuit Studio

In-silico design surface for genetic circuits in CAR-T, CAR-NK and CAR-macrophage
therapies. Extends the Voigt lab's design-automation flow (Cello, *Science* 2016;
Cello 2.0, 2022) from *E. coli* to mammalian therapeutic chassis.

**Live page:** https://claude.ai/artifact/XYqD6T2V5XebbgCtikgeAt

## What it does

A Boolean specification is minimized to NOR/NOT, assigned to a library of repressor
gates, and solved numerically through their Hill response functions — the same flow
Cello runs, with the bacterial library carried over as KRAB fusions and extended with
synthetic zinc-finger TFs.

Gate response: `y = ymin + (ymax - ymin) / (1 + (x/K)^n)`, where `x` is the summed
activity of the gate's input promoters (tandem) in RPU. Circuits are solved by
relaxation (`α = 0.30`) rather than algebraically, so sequential topologies with
feedback converge to a real steady state and retain history.

## Circuits in this build

| Chassis | Specification | Gates | Depth | Notable |
|---|---|---|---|---|
| CAR-T | `HER2 ∧ hypoxia ∧ ¬CD19` | 5 | 4 | NOT-gate safety veto; NFAT-gated IL-12 |
| CAR-NK | `(MICA ∨ B7-H6) ∧ ¬TGF-β` | 2 | 2 | TGF-β rerouted from suppressor to input |
| CAR-M | latch, set on `hypoxia ∧ lactate` | 5 | 4 | Bistable NOR latch; rapalog reset |

## Verification

`checks/verify_circuits.js` solves every input combination through the gate library
and checks it against the Boolean spec, then tests the CAR-M latch from both initial
conditions.

```bash
node checks/verify_circuits.js
```

Current status: 0 mismatches across all three circuits. Worst-case ON/OFF separation
is 21-fold (CAR-NK, 5.50 vs 0.26 RPU). The CAR-M latch holds state with no input and
resets only on rapalog.

## Status of the numbers

The Hill parameters are **design targets, not measurements**. They are plausible for
KRAB-fused synthetic TFs delivered lentivirally, but have not been measured in primary
T, NK or monocyte-derived cells. What is verified is the topology. Each gate needs a
per-chassis dose-response before any wet-lab run, because KRAB silencing strength,
copy number and chromatin position will move `K` and `n` substantially.

## Layout

```
platform/
  circuit-studio.html        single-file page (published as the artifact)
  checks/verify_circuits.js  numerical verification of the circuit topologies
```
