# Multi-region & disaster recovery

## Two targets
**RTO** is how long you may be down. **RPO** is how much recent data you may lose, measured in time. Agree both before choosing a design.

| Strategy | Recovery | Cost |
|---|---|---|
| Backup and restore | hours | lowest |
| Pilot light | tens of minutes | low |
| Warm standby | minutes | medium |
| Active-active | near zero | highest |

The times are rough guides; only a drill shows yours.

- **Replication:** asynchronous can lose recent writes; synchronous adds cross-region latency to every write.
- **Split brain:** use a quorum or one clear authority before promoting a standby.
- **Backups:** replication copies deletions too, so keep isolated point-in-time backups and test restoring them.
- **Cells:** split users into independent stacks to limit the blast radius.

<div class="deep">

### Deep dive: failback
Returning home is its own migration: reconcile writes, resync, shift traffic gradually and keep a way back.
</div>

## Dojo card
**Remember:** an untested recovery plan is a guess. **Trade-off:** lower RTO and RPO cost money and complexity.
