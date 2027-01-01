---
title: Dojo Trainer Guide
---
# Outcomes
Learners can estimate load, draw a design, find its failure modes and defend a trade-off.

# One-day plan
| Time | Activity |
|---|---|
| 09:00 | Method and estimation |
| 10:30 | Scaling, caching and data |
| 13:00 | Messaging and reliability |
| 14:30 | GenAI, LLM serving and AI agents |
| 15:30 | Multi-region recovery |
| 16:00 | Team design and review |

# Tools for class
Use the calculator tabs (Estimate, SLO budget, Queueing, Sharding, LLM cost) for the sizing blocks, the Trade-offs, Investigation, Error budget and Design duel games for team debate, and Flashcards for the recap.

# Facilitation
Ask "what breaks first?" and "what did you give up?" Change one requirement halfway through.

# Rubric (0 to 2 each)
Scope, estimates, design, failure handling, trade-offs.

# Architecture session
Give teams one clinic scenario. Each chooses an application, data and security architecture, then another team attacks the weakest assumption.

# Run of show: 90-minute design lab
| Minutes | Activity | Debrief prompt |
|---|---|---|
| 0-10 | Scope and estimate | Which number matters most? |
| 10-35 | First design | What did you leave out? |
| 35-55 | Inject a failure | Who notices first? |
| 55-75 | Compare alternatives | When is the other one better? |
| 75-90 | Score and reflect | What would you revisit? |

# Common misconceptions
A cache is not durable storage. A queue does not add processing capacity. Replicas are not backups. A timeout does not mean failure.

# Rubric levels
0: missing. 1: named. 2: justified with a number or a failure case.

# Incident seminar (45 minutes)
Teams read one casebook entry, draw the failure chain, propose safeguards and defend the cost of each.
