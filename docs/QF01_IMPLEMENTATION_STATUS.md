# QF01 · 14 Desember 2026

Kandidat Preview berbasis 59dbdc1a04987ceeb97f8577f3f8ba0437b798c5. SHA kandidat mengikuti commit yang memuat dokumen ini. Lihat QF01_DEPLOYMENT_LOG.md untuk identitas deployment.

| Modul | Lokasi perubahan | Status |
|---|---|---|
| Auth | src/App.tsx, src/lib/masterDirectory.ts, functions/api/[endpoint].ts | IMPLEMENTED di kandidat. Login Staff versi sebelumnya LIVE berdasarkan konfirmasi pengguna |
| Feedback | handler Pages dan google-readonly | IN PROGRESS |
| BNPL | api/bnpl-manual-input.ts | IN PROGRESS |
| Access Log | api/access-log-v3.ts, AccessLogV3 | IN PROGRESS |
| Scorecard | scorecardMath, StaffScorecard360, api/staff-scorecard.ts | IN PROGRESS |
| Blackbook | api/blackbook.ts, StaffScorecard360 | IN PROGRESS |
| Spec Card | SpecCardStudio | IN PROGRESS, lokal |
| Issue | api/smart-issue-monitor.ts, SmartIssueInbox | IN PROGRESS |

FeaturePanel mengisolasi kegagalan render modul. Tujuh flag default aktif di Preview dan belum diaktifkan di Production. Jangan promosikan branch ini secara utuh.
