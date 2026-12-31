---
title: "NTLM Coercion in 2026: The Three Calls Microsoft Won't Patch"
date: 2026-12-31T18:04:02+08:00
updated: 2027-01-01T02:58:28+08:00
categories: [Research]
tags: [windows, privilege-escalation, smb, ntlm]
summary: "Three authenticated RPC calls remain unpatched in 2026, while Microsoft hardens relay targets instead of fixing the coercion sources."
---

It's late 2026, and NTLM is deprecated. Windows Server 2025 enables its core relay mitigations by default — LDAP channel binding and AD CS Extended Protection for Authentication (Enabled – When Supported), enforced outbound SMB signing, and complete removal of NTLMv1. On paper, the NTLM relay path is narrowing.

Yet three authenticated RPC primitives — MS-RPRN, MS-DFSNM, and MS-EVEN — still work unchanged. The coercion flow is the same in each: a standard domain user invokes an RPC method over an authenticated SMB named pipe (`\pipe\spoolss`, `\pipe\netdfs`, or `\pipe\eventlog`) and supplies an attacker-controlled host or UNC path. The target service, running as SYSTEM, opens that remote path — and Windows authenticates outbound using the machine account's NTLMv2 credentials. If the attacker can capture or relay that authentication, it can be used against LDAP (RBCD write) or AD CS (certificate request). Microsoft treats all three as intended protocol behavior rather than code defects. None has a CVE, a patch, or published remediation beyond relay-side hardening.

This is a technical survey of those three primitives, the coercion bugs Microsoft did patch, and why authenticated machine-account coercion remains a viable first step toward RBCD + S4U2Self/Proxy and AD CS relay chains.

---

## The Unpatched Three

### 1. PrinterBug — MS-RPRN (`\pipe\spoolss`)

The oldest of the living coercion primitives. In 2018, Lee Christensen and Will Schroeder demonstrated that `RpcRemoteFindFirstPrinterChangeNotificationEx` [^1] — a Print Spooler RPC method — would cause any Windows machine with the Spooler service running to authenticate back to an attacker-specified host. The caller needs nothing more than a valid domain account.

Microsoft's response was clear: this is intended functionality [^2]. The Print Spooler is designed to notify clients about printer changes, and the notification mechanism involves connecting to the specified host. The fact that the connection authenticates as the machine account is a consequence of how Windows services operate, not a bug.

Eight years later, the behavior is unchanged. Any domain controller running the Print Spooler — and many still do, because the service remains enabled by default on Windows Server — will authenticate to any host a standard user names. The mitigation has always been the same: disable the Print Spooler on domain controllers and other sensitive servers. No code fix exists.

**Protocol:** MS-RPRN, `\pipe\spoolss`
**Authentication required:** Any valid domain account
**Coercion type:** SMB (machine-account NTLM to attacker host)
**Microsoft status:** Won't fix — considered intended protocol behavior
**CVE:** None

### 2. DFSCoerce — MS-DFSNM (`\pipe\netdfs`)

In June 2022, Filip Dragovic published DFSCoerce [^3], demonstrating that `NetrDfsRemoveStdRoot` and `NetrDfsAddStdRoot` — administrative operations in the Distributed File System Namespace Management protocol — trigger outbound machine-account authentication when given an attacker-controlled server name. The DFS Namespace service, running as SYSTEM, connects to the named server to perform a share-level lookup. On a domain controller, that means the DC machine account authenticates to whatever the caller specifies.

Microsoft's response was not a patch. Daniel Naim of the Microsoft Security team published a blog post [^4] on July 1, 2022, announcing that Defender for Identity would raise a high-severity alert when DFS-based coercion was detected against a domain controller. For remediation, Microsoft pointed administrators to KB5005413 [^5] — the PetitPotam mitigation advisory from July 2021 — stating that its guidance "will also prevent DFSCoerce and other NTLM attack methods."

The distinction matters: KB5005413 hardens the *relay target* (AD CS web enrollment) by enabling Extended Protection for Authentication. It does not address the *coercion source*. The DFS Namespace service still authenticates outbound to arbitrary servers. What KB5005413 prevents is the attacker *relaying* that authentication to a certificate authority — one of several possible relay targets, but not the only one.

We validated DFSCoerce on Windows Server 2022 build 20348.6019 — the December 2026 cumulative update, the same build that patches the EFS coercion gap. The DFS Namespace service still authenticates outbound as the DC machine account when driven by a standard domain user. No feature flag gates this behavior. No code change has been made.

**Protocol:** MS-DFSNM, `\pipe\netdfs`
**Authentication required:** Any valid domain account
**Coercion type:** SMB (machine-account NTLM to attacker host); HTTP if WebClient is running
**Microsoft status:** Unpatched — detection-only response (Defender for Identity), mitigations point to KB5005413 (relay-side hardening)
**CVE:** None

### 3. CheeseOunce — MS-EVEN (`\pipe\eventlog`)

The Event Log Remoting Protocol (MS-EVEN) [^6] exposes methods that accept UNC paths for log file backup and restore operations. When called with an attacker-controlled path, the Event Log service — running as SYSTEM — initiates an outbound SMB connection and authenticates as the machine account.

This technique, sometimes called CheeseOunce, targets the `\pipe\eventlog` named pipe. Like PrinterBug and DFSCoerce, it requires only a standard domain account. Unlike ShadowCoerce (which requires local Administrators or Backup Operators membership), there is no access-control gate beyond basic domain authentication.

Microsoft has not published a CVE, patch, or guidance specific to this technique. The Event Log service is a core Windows component that cannot be disabled without significant operational impact — unlike the Print Spooler, which can be turned off on servers that don't need printing.

**Protocol:** MS-EVEN, `\pipe\eventlog`
**Authentication required:** Any valid domain account
**Coercion type:** SMB (machine-account NTLM to attacker host)
**Microsoft status:** Unpatched — no CVE, no advisory, no public Microsoft response
**CVE:** None

---

## What Has Been Patched

For context, here's what Microsoft *has* fixed — and how they fixed it.

### PetitPotam (Unauthenticated) — CVE-2021-36942

The original PetitPotam disclosure by Gilles Lionel (topotam) [^7] in July 2021 showed that `EfsRpcOpenFileRaw` could be called *without authentication* on the LSARPC pipe, triggering machine-account authentication. Microsoft patched this in August 2021 by blocking anonymous callers on the affected EFS RPC methods.

The authenticated variant — calling the same EFS methods with valid domain credentials via `\pipe\efsrpc` — was not patched and still works where the EFS service is running. Microsoft classified the remaining authenticated vectors as by design [^2].

### ShadowCoerce — CVE-2022-30154

The File Server VSS Agent Service (MS-FSRVP) [^8] exposed coercion through `IsPathSupported` and `IsPathShadowCopied`. Microsoft patched this in June 2022 (KB5014692). However, this technique was already limited: it requires the File Server VSS Agent role (not installed by default) and the caller must be in the target's local Administrators or Backup Operators group.

### EFS Pre-Impersonation Gap (Our Finding)

We discovered that `efslsaext.dll` calls `NetShareGetInfo` in its path validation function *before* `RpcImpersonateClient` — meaning the PetitPotam mitigation (impersonation + remote device check) doesn't cover the path resolution step. This was live from March 2022 through September 2026; we verified it on builds 20348.587 and 20348.5622, and the code remained unchanged across the cumulative updates in between. Microsoft silently fixed it in the December 2026 cumulative update (OS build 20348.6019, KB5143584; `efslsaext.dll` 10.0.20348.6016) by gating the call behind a feature flag (`Feature_3063577914`, ID `63220467`) that routes to `LocalShareGetInfo` instead. No CVE was assigned.

---

## The Pattern

A pattern emerges when you line up the responses:

| Technique | Microsoft Action | Timeline |
|---|---|---|
| PrinterBug (2018) | Won't fix — intended behavior | Never patched |
| PetitPotam unauthenticated (2021) | CVE-2021-36942, security update | Patched Aug 2021 |
| PetitPotam authenticated (2021) | By design — mitigations in KB5005413 | Never patched |
| ShadowCoerce (2022) | CVE-2022-30154, security update | Patched Jun 2022 |
| DFSCoerce (2022) | Detection + KB5005413 reference | Never patched |
| CheeseOunce | No public response | Never patched |
| EFS pre-impersonation gap (ours) | Silent feature flag | Fixed Dec 2026, no CVE |

Microsoft patches coercion when it crosses a specific threshold. Unauthenticated PetitPotam and ShadowCoerce — the latter an access-control bypass rather than an unauthenticated primitive — both received CVEs and security updates. The pattern suggests the threshold is *unauthenticated* access or a clear deviation from the protocol's intended behavior.

For techniques that require authentication — PrinterBug, DFSCoerce, authenticated PetitPotam, CheeseOunce — there has been no fix. Where Microsoft has responded (PrinterBug, DFSCoerce, authenticated PetitPotam), its position is that the services are operating as designed: the caller is authenticated, the service is performing the network operation the protocol specifies, and the fact that the caller chose a malicious destination is treated as a configuration problem, not a code defect. There is no public Microsoft position on CheeseOunce.

The EFS pre-impersonation gap is the exception that proves the rule: it *was* a code defect (path validation making a network call before impersonation), and Microsoft fixed it — but silently, with a feature flag, and without a CVE.

## Why It Matters

Each of these unpatched techniques produces the same output: a machine-account NTLMv2 authentication to an attacker-controlled host. What an attacker does with that authentication determines the impact:

**RBCD + S4U2Self/Proxy → Domain Admin.** If the attacker can relay the DC machine-account NTLM to LDAP — for SMB-coerced authentication that means bypassing MIC enforcement or using an HTTP coercion path such as WebClient — and write the `msDS-AllowedToActOnBehalfOfOtherIdentity` attribute on the DC's computer object, they can impersonate any user to any service on the DC. This is the chain we implemented in both EFSbaddie and DFSbaddie, taking a standard domain user to Domain Admin. In the lab, `ntlmrelayx` did not complete the SMB→LDAP relay, so those PoCs perform the RBCD write through a direct LDAP bind as the DC machine account; the coercion itself starts from a standard domain user, and the rest of the chain (RBCD → S4U2Self/Proxy → DCSync) is demonstrated end to end.

**ADCS relay → certificate as the machine account.** Relaying to an AD CS web enrollment endpoint that accepts NTLM (before KB5005413 mitigations) yields a certificate for the DC machine account, which grants DCSync. This was the original PetitPotam impact.

**NTLMv2 cracking.** The captured hash can be attacked offline. Machine-account passwords are long and random, so this is impractical in most cases — but the hash material itself proves the coercion occurred.

The relay-side mitigations (LDAP signing, LDAP channel binding, EPA, SMB signing) reduce the attack surface significantly. Windows Server 2025 ships many of these as defaults. But "significantly reduced" is not "eliminated" — and environments that haven't upgraded, or that have exceptions for compatibility, remain vulnerable to the full chain.

### Does relay-to-RBCD work on default Windows Server 2025?

Not on a fresh 2025 deployment. Coercion still works by default — PrinterBug only needs the Spooler service running and a valid domain account — but converting it into RBCD depends on the LDAP relay leg:

1. **LDAP relay is blocked by default on new AD deployments.** Server 2025 requires LDAP signing/sealing by default for new Active Directory deployments, and LDAP channel binding defaults to Enabled – When Supported. The classic unsigned LDAP relay that a permissive lab allows no longer succeeds by default.
2. **SMB→LDAP cross-protocol relay is not clean anyway.** SMB-coerced NTLM carries MIC/cross-protocol checks; targeting LDAP usually requires an HTTP/WebClient coercion path, and WebClient is not running by default on Windows Server. This is why `ntlmrelayx` did not complete the relay in our lab.
3. **RBCD prerequisites remain default-friendly.** `ms-DS-MachineAccountQuota = 10` lets a standard user create an attacker machine account, and in our lab the DC machine account could write its own `msDS-AllowedToActOnBehalfOfOtherIdentity` attribute. S4U2Self/S4U2Proxy and DCSync work once RBCD is written.
4. **Where it still works:** domains upgraded from older Windows versions that kept LDAP signing negotiated (`LDAPServerIntegrity = 1`) and channel binding unset, or a DC with a compatibility exception; a weak LDAP/AD CS endpoint combined with an HTTP coercion path. Surviving SMB relay targets are mostly non-DC member servers, since Server 2025 requires outbound SMB signing only, not inbound on every server.

So on a clean Server 2025 DC, the coercion primitive survives but the relay-to-RBCD chain is no longer expected to work by default. Our Server 2022 lab DC — which had `LDAPServerIntegrity = 1` and no channel binding enforcement — left the relay target open; that is the configuration the new 2025 defaults break.

## The Gap That Remains

The fundamental issue is architectural: Windows services running as SYSTEM will authenticate outbound as the machine account when performing network operations specified by RPC callers. This is how the Print Spooler notifies clients, how DFS resolves namespace targets, how the Event Log handles remote backup paths. The machine-account authentication is not a bug in any individual service — it's a consequence of how Windows services have always operated.

Microsoft's approach has been to harden the relay targets rather than eliminate the coercion sources. This is pragmatic: changing how services authenticate would break legitimate administrative workflows. But it means the coercion primitives remain available to anyone with a domain account, and the security of the domain depends entirely on whether *every* relay target is properly hardened.

As long as one relay target is misconfigured — an AD CS instance without EPA, an LDAP endpoint without channel binding, a legacy application accepting NTLM — the gap between "standard domain user" and "Domain Admin" is a single RPC call to a pipe that Microsoft has decided not to patch.

---

## References

[^1]: Lee Christensen / Will Schroeder, [SpoolSample](https://github.com/leechristensen/SpoolSample) (2018), the original PrinterBug proof of concept using `RpcRemoteFindFirstPrinterChangeNotificationEx`.

[^2]: Joshua Foster, Horizon3.ai, [The Elephant in the Room: NTLM Coercion and Understanding Its Impact](https://horizon3.ai/attack-research/n0-attack-paths/elephant-room-ntlm-coercion-understanding-its-impact/) (January 9, 2024) — documents Microsoft's "by design" stance on PrinterBug and catalogs coercion techniques with their patch status.

[^3]: Filip Dragovic (Wh04m1001), [DFSCoerce](https://github.com/Wh04m1001/DFSCoerce) (June 2022), the original public disclosure of MS-DFSNM coercion.

[^4]: Daniel Naim, Microsoft Security Blog, [How Microsoft Defender for Identity protects against DFSCoerce](https://techcommunity.microsoft.com/blog/microsoft-security-blog/how-microsoft-defender-for-identity-protects-against-dfscoerce/3562912) (July 1, 2022) — Microsoft's official response: detection alert and KB5005413 reference. No CVE, no security update.

[^5]: Microsoft, [KB5005413 — Mitigating NTLM Relay Attacks on Active Directory Certificate Services (AD CS)](https://support.microsoft.com/en-us/topic/kb5005413-mitigating-ntlm-relay-attacks-on-active-directory-certificate-services-ad-cs-3612b773-4043-4aa9-b23d-b87910cd3429) (July 23, 2021) — relay-side mitigations for AD CS. Addresses the target, not the coercion source.

[^6]: Microsoft, [MS-EVEN — EventLog Remoting Protocol](https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-even/), the RPC interface for remote event log management.

[^7]: Gilles Lionel (topotam), [PetitPotam](https://github.com/topotam/PetitPotam) (July 2021), the original MS-EFSRPC coercion disclosure.

[^8]: Microsoft, [CVE-2022-30154 — Microsoft File Server Shadow Copy Agent Service Elevation of Privilege Vulnerability](https://msrc.microsoft.com/update-guide/vulnerability/CVE-2022-30154) (June 14, 2022), the ShadowCoerce fix.
