# Knowledge from YouTube channels

What health and Ayurveda channels teach, graded against this guide and [07-safety-and-evidence.md](../07-safety-and-evidence.md). Built with the `youtube-channel-insights` skill (`.claude/skills/`). The guide chapters are not edited automatically; proposed changes sit in each channel file.

- `channels/<handle>.md`: framework, agreements, overreach, safety flags, takeaways
- [`comparison.md`](comparison.md): the top 10 Ayurveda channels side by side
- `claims.csv`: the claims ledger, one row per claim (ids `AY-0001`…), with guide view, evidence grade and risk. **Append-only**: see below
- `creator-stances.csv`, `creator-grades.csv`: the ledger in the creator-ledger format shared with Asset-Classes and Time-Cycles (generated)
- `sweeps/<YYYY-MM>.csv`: monthly candidates for the ledger (generated)
- [`clean-living-products-india-2027.md`](clean-living-products-india-2027.md): product picks for India for [Chapter 9](../09-clean-living.md) (not from YouTube)
- `../data/youtube/<handle>/`, `../data/youtube_v2/<handle>/`: queries, inventory, videos read

## The claims ledger

`claims.csv` only grows. CI (`analysis/checks/check_repo.py`, check `ledger`) fails if a locked row is edited, deleted or moved; `claims.lock` holds each locked row's hash. To correct a claim, append a new row with `supersedes` set to the old id.

- **Monthly sweep:** `python3 -I analysis/claims/sweep.py` re-lists every studied channel from its public search page and writes `sweeps/<month>.csv` with the new titles that make a cure claim or name a remedy with a condition. A person reads each candidate, grades it against the guide and 07, appends the ones worth keeping, then runs `python3 -I analysis/claims/ledger.py lock`.
- **Grading:** each claim carries the guide's evidence label (`green`, `yellow`, `red`, or `none` when the guide grades nothing for that use) and the guide's view (`agrees`, `new`, `goes-further`, `contradicts`). A claim counts as *supported* when the label is green or yellow and the guide agrees or adds nothing against it. It counts as *beyond the evidence* when the label is red or the guide view is goes-further or contradicts. Otherwise it is ungraded.
- **Creator grades:** `python3 -I analysis/claims/ledger.py export` writes the two shared-format files. A stance is always `1` (the creator asserts the claim); `correct` is 1 for supported, 0 for beyond the evidence and blank when ungraded. There is no horizon or price benchmark; `benchmark` names the guide label instead. Ids are qualified as `ayurveda:AY-0001` across repositories.
- The 61 claims that appear in three or more language groups ([youtube-v2.md](../research/youtube-v2.md), G2) are rows AY-0048 to AY-0108. They are graded by hand in `analysis/claims/g2_grades.csv`, and each row's source video is the most-viewed title naming the pair.

## Channels studied

| Channel | Studied | Videos listed / read | One-line takeaway |
|---|---|---|---|
| [@SatvicMovement](channels/SatvicMovement.md) | 2026-12-06 | 439 / 18 | Naturopathy with "cure any disease" promises (2018–22) turning into classical Ayurveda and nutrition (2025–26). Useful routines; sun gazing and stopping medication are real risks |
| [@SwamiRamdevOfficial](channels/SwamiRamdevOfficial.md) | 2026-12-06 | 1,104 / 1 | Pranayama and routine; cure titles; captions off |
| [@Sanyasi_Ayurveda](channels/Sanyasi_Ayurveda.md) | 2026-12-06 | 453 / 4 | One-remedy promises; "sugar cured in a week" |
| [@RajivdixitjiOfficial](channels/RajivdixitjiOfficial.md) | 2026-12-06 | 842 / 3 | Vagbhata rules as nationalism; some false physiology |
| [@DrRobinSharma](channels/DrRobinSharma.md) | 2026-12-06 | 1,152 / 1 | Shorts; sponsored diabetes product |
| [@AyurvedaforEveryoneOfficial](channels/AyurvedaforEveryoneOfficial.md) | 2026-12-06 | 797 / 5 | Most text-faithful; sells own supplements |
| [@Mishraveda](channels/Mishraveda.md) | 2026-12-06 | 890 / 0 | Panacea titles (ghee, shilajit, cancer) |
| [@DrMuraliManoharChirumamilla](channels/DrMuraliManoharChirumamilla.md) | 2026-12-06 | 1,244 / 2 | Telugu MD; Ayurveda + HbA1c; closest to the guide |
| [@VidyaSagarAyurveda](channels/VidyaSagarAyurveda.md) | 2026-12-06 | 602 / 0 | Highest cure-title share; cancer claims |
| [@NityanandamAyurveda](channels/NityanandamAyurveda.md) | 2026-12-06 | 449 / 3 | Careful prep and doses; but eating lime |
| [@goyalsahabkenuskhe](channels/goyalsahabkenuskhe.md) | 2026-12-06 | 705 / 3 | Podcast vaidya; self-dosed sarpagandha |

### Regional and English channels (v2, [research/youtube-v2.md](../research/youtube-v2.md))

Two transcripts tried per channel; the third column gives titles listed / transcripts readable of tried.

| Channel | Studied | Videos listed / read | One-line takeaway |
|---|---|---|---|
| [@DrXavier](channels/DrXavier.md) (ml) | 2026-12-30 | 1,378 / 0 of 2 | Malayalam doctor; food and home remedies; captions unreadable |
| [@villagetipsofficial](channels/villagetipsofficial.md) (ml) | 2026-12-30 | 165 / 2 of 2 | Single-herb explainers; "diabetes will be eradicated" by vijaysar |
| [@UnaveaMarunthu](channels/UnaveaMarunthu.md) (ta) | 2026-12-30 | 539 / 0 of 2 | Tamil home remedies; 16% cure titles; purgative "gut cleaning" |
| [@ethnichealthcaredr.b.yogav9240](channels/ethnichealthcaredr.b.yogav9240.md) (ta) | 2026-12-30 | 978 / 0 of 2 | Tamil PCOS and sexual-health Shorts; 266M views; captions unreadable |
| [@drvinayakhebbar](channels/drvinayakhebbar.md) (kn) | 2026-12-30 | 353 / 2 of 2 | Kannada vaidya; classical daily routine; closest to the guide |
| [@DrGowriammaAstrologyAyurveda](channels/DrGowriammaAstrologyAyurveda.md) (kn) | 2026-12-30 | 328 / 1 of 2 | Beauty remedies plus astrology |
| [@arhamayurvedmarathi](channels/arhamayurvedmarathi.md) (mr) | 2026-12-30 | 972 / 2 of 2 | Classical dosha teaching; routine family castor-oil purges |
| [@jivansanjivanihealth](channels/jivansanjivanihealth.md) (mr) | 2026-12-30 | 554 / 0 of 2 | Highest cure-title share in either study (33%); "tooth worm" remedy |
| [@KnowledgeforGoodHealth](channels/KnowledgeforGoodHealth.md) (bn) | 2026-12-30 | 404 / 2 of 2 | School talks; antacids are "a business"; invented statistics |
| [@dr.alokedebnath7938](channels/dr.alokedebnath7938.md) (bn) | 2026-12-30 | 296 / 2 of 2 | "Forever, without medicine" for gas and premature ejaculation |
| [@Manhar.D.PatelOfficial](channels/Manhar.D.PatelOfficial.md) (gu) | 2026-12-30 | 863 / 0 of 2 | "Goodbye forever to cataract"; "1000%" fat loss |
| [@healthtipsgujarati88](channels/healthtipsgujarati88.md) (gu) | 2026-12-30 | 1,148 / 1 of 2 | "All urinary diseases cured" by two foods |
| [@TheChopraWell](channels/TheChopraWell.md) (en) | 2026-12-30 | 542 / 2 of 2 | Meditation and "reverse ageing"; little practical Ayurveda |
| [@JohnDouillardsLifeSpa](channels/JohnDouillardsLifeSpa.md) (en) | 2026-12-30 | 954 / 2 of 2 | Seasonal digestion and routines; sells products |
| [@banyanbotanicals](channels/banyanbotanicals.md) (en) | 2026-12-30 | 348 / 2 of 2 | How-to videos for its own oils; no cure language |
| [@EasyAyurvedaEnglish](channels/EasyAyurvedaEnglish.md) (en) | 2026-12-30 | 915 / 1 of 2 | Classical texts; promotes a course on stopping diabetes medicine |
