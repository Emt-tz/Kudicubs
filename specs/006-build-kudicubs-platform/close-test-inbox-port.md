# Close the old test inbox (port 8025) on the server

**State read just now (read-only):** `http://35.175.237.89:8025/api/v1/messages` answers 200 from the open internet, and security group `sg-056ddf116e0591346` (us-east-1) allows 80, 443, 22 and **8025** from 0.0.0.0/0. The inbox is the old local test mail catcher. Real sign-in codes now go out through Amazon SES, so nothing new arrives there, but it still holds old messages (earlier sign-in codes, including a team-console address) and anyone can read them.

**Fix (one rule, reversible):** remove only the 8025 rule.

```
aws ec2 revoke-security-group-ingress --region us-east-1 --group-id sg-056ddf116e0591346 \
  --protocol tcp --port 8025 --cidr 0.0.0.0/0
```

To undo it, run the same command with `authorize-security-group-ingress`.

**Optional follow-ups (Hakim decides):**
- Sign-in to the team console: change any sign-ins whose codes were visible there if they were still valid (codes last 1 hour, so old ones are already dead).
- Port 22 (SSH) is also open to the world. Sign-in is by short-lived EC2 Instance Connect keys, but narrowing it to Hakim's IP is worth doing.
- The old test inbox container can stay running locally; only the public rule matters.

**Not done.** No firewall rule has been changed.
