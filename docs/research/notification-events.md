# Events in Cadence that could trigger a Notification

Research for [#3](https://github.com/antonparamonov/ai-software-factory/issues/3), part of the Notifications map [#1](https://github.com/antonparamonov/ai-software-factory/issues/1).

**Question:** What events does Cadence's code currently produce that someone other than the person acting might want to hear about? For each one: where it happens, who acts, who is affected, and whether an email already goes out.

**Source:** the code itself, read on the local `dev` branch at commit `eb70703` ("add-wayfinder-skill"). That is the branch with the Refund Request, Team Licence, mailer and glossary work. `main`/`origin` (`0dc4038`) is an older snapshot that has none of `refunds.server.ts`, `mailer.server.ts`, `admin.refunds.tsx` or `GLOSSARY.md`. Every `file:line` below refers to `dev@eb70703`. The vocabulary comes from `GLOSSARY.md` (working copy, which adds **Notification**).

## How to read the code's names

| Code | Glossary term |
| --- | --- |
| `UserRole.Admin` (`app/db/schema.ts:11`) | Platform Admin |
| `TeamMemberRole.Admin` (`schema.ts:40`) | Team Admin |
| `coupons` table, "coupon", "redeem" (`schema.ts:280`, `redeem.$code.tsx`) | Seat, claiming a Seat |
| `coupons.redeemedAt` set | Claimed Seat |
| `refunds` table, `RefundStatus` open/approved/declined (`schema.ts:34`, `:232`) | Refund Request (Open / Approved / Declined) |
| `refunds.amountRefunded` set on approval | Refund (amount only, with no money movement modelled) |
| `getSeatAvailability` → `"on_hold"` (`refunds.server.ts:111`) | Unclaimed Seat on a Team Licence with an Open Refund Request |
| `comments` with `parentId = null` | "question" in the instructor UI (`instructor.questions.tsx`), with no glossary term |

## Email today

There is one mail path: `sendEmail` in `app/lib/mailer.server.ts:67`. It uses Postmark when `POSTMARK_SERVER_TOKEN` is set and writes `.outbox/*.json` otherwise. It has exactly **two callers**, and both email **only the buyer**:

- `app/routes/courses.$slug.refund.ts:75`: confirms to the buyer that their Refund Request was raised (email built in `raiseRefundRequest`, `refunds.server.ts:394`).
- `app/routes/admin.refunds.tsx:130`: tells the buyer their Refund Request was approved or declined, including the Platform Admin's note (`buildDecisionEmail`, `refunds.server.ts:736`).

Nothing else emails anyone. `enrollUser` in `courses.$slug.purchase.tsx:145` takes a `sendEmail: boolean` flag, but its body is a stub (`// Would send welcome email here`, line 174), and the action passes `false`. No email goes to a Platform Admin, an Instructor or a Team Admin anywhere.

## Candidate Notification events

Acting on your own behalf (e.g. a receipt for your own Purchase) is a Toast or email concern, not a Notification, so "Affected" lists only **other** people. Value: **H** = clearly worth a Notification in v1, **M** = useful, **L** = probably noise.

### Refunds

| # | Event | Where | Who acts | Affected (could be notified) | Email today | Value |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Refund Request raised on an Individual Purchase | `courses.$slug.refund.ts` action → `raiseRefundRequest` (`refunds.server.ts:357`) | Student (buyer) | **Platform Admins** (one must decide it); Instructor of the course | Buyer only (confirmation) | **H**: Platform Admins currently learn of Open Refund Requests only by visiting `/admin/refunds` |
| 2 | Refund Request raised on a Team Licence | same as 1; `kind === "team_licence"` | Team Admin (buyer) | **Platform Admins**; Instructor. Its Unclaimed Seats go on hold (`getSeatAvailability`, `refunds.server.ts:117`), but the Students holding those links aren't known until they try to claim | Buyer only | **H** for Platform Admins |
| 3 | Refund Request approved, Individual Purchase: the buyer's Enrollment ends and they become Lapsed (unless they also hold a Claimed Seat, ADR 0004) | `admin.refunds.tsx` action (`intent=approve`) → `approveRefundRequest` (`refunds.server.ts:614`) | Platform Admin | **Student** (buyer); Instructor (loses a Student) | Yes, to the buyer (`Refund approved — <course>`) | **H**: pairs with the existing email; Instructor M |
| 4 | Refund Request approved, Team Licence: its Unclaimed Seats are marked `refundedAt` and can never be claimed | same function, team branch (`refunds.server.ts:628–644`) | Platform Admin | **Team Admin** (buyer); Instructor | Yes, to the buyer | **H** |
| 5 | Refund Request declined, with a required note | `admin.refunds.tsx` action (`intent=decline`) → `declineRefundRequest` (`refunds.server.ts:692`) | Platform Admin | **Student or Team Admin** (buyer). For a Team Licence, its Unclaimed Seats come off hold | Yes, to the buyer (`Refund declined — <course>`, with the note) | **H** |
| 6 | Refund issued (Pending Refund → Issued Refund) | **Not in code.** The glossary defines Pending/Issued/Failed Refund, but `RefundStatus` has only open/approved/declined, and no payment provider is integrated | System (payment provider) | Student or Team Admin (buyer) | No | **H** once it exists; the approval email already says the money "is on its way" |
| 7 | Refund failed (Failed Refund) | **Not in code** (same gap as 6) | System | Buyer; **Platform Admins** (must act) | No | **H** once it exists |
| 8 | Refund eligibility about to lapse: 14-day window closing, or nearing the Watch Limit (1 h) or the 50% completion limit | **Not an event in code.** The rules are only checked on demand (`refund-rules.ts`, `checkRefundRequest` `refunds.server.ts:270`). Would need a scheduled job or a check in `api.video-tracking.ts` | System (time / watching) | Student (buyer) | No | L: arguably works against the business; flagged for the spec to decide |

### Purchases, Team Licences and Seats

| # | Event | Where | Who acts | Affected | Email today | Value |
| --- | --- | --- | --- | --- | --- | --- |
| 9 | Individual Purchase made (and Enrollment created) | `courses.$slug.purchase.tsx` action, `intent=confirm-purchase` → `createPurchase` (`:180`) + `enrollUser` (`:145`) | Student | **Instructor** (a sale and a new Student) | No (welcome email stubbed out, `:174`) | M: an Instructor "new sale" Notification is common; a receipt to the buyer is their own action |
| 10 | Team Licence bought (Seats created) | same action, team branch → `createTeamPurchase` (`:245`), `generateCoupons` (`:222`) | Team Admin | **Instructor** | No | M |
| 11 | Seat claimed (Unclaimed → Claimed Seat; Enrollment created) | `redeem.$code.tsx` action → `redeemCoupon` (`:47`) | Student | **Team Admin** who bought the Team Licence; Instructor (new Student) | No | **H** for the Team Admin: today they see it only on `/team`. Also matters because a Claimed Seat makes the Team Licence unrefundable (ADR 0003) |
| 12 | Last Seat on a Team Licence claimed (no Unclaimed Seats left) | Derived from 11; nothing in code marks it | Student | Team Admin | No | L–M; not a glossary term |
| 13 | Attempt to claim a Seat that is on hold or refunded | `redeemCoupon` returns `SEAT_ON_HOLD` / `SEAT_REFUNDED` (`redeem.$code.tsx:61–66`) | Student | Team Admin (someone they shared a link with was turned away) | No | L |

### Enrollments

| # | Event | Where | Who acts | Affected | Email today | Value |
| --- | --- | --- | --- | --- | --- | --- |
| 14 | Enrollment created (by an Individual Purchase or a Claimed Seat) | `enrollUser` (`courses.$slug.purchase.tsx:145`); `redeemCoupon` (`redeem.$code.tsx:107`) | Student | Instructor | No | M; overlaps 9 and 11, so pick one framing |
| 15 | Enrollment ended (Student becomes Lapsed) | Only in `approveRefundRequest` (`refunds.server.ts:658`); no other code deletes Enrollments | Platform Admin | Student; Instructor | Yes, via the approval email | Covered by 3 |

### Comments, replies and Instructor questions

| # | Event | Where | Who acts | Affected | Email today | Value |
| --- | --- | --- | --- | --- | --- | --- |
| 16 | Question asked (top-level comment on a lesson) | `courses.$slug.lessons.$lessonId.tsx` action, `intent=create-comment`, `parentId` null → `createComment` (`:404`) | Student | **Instructor** of the course (it lands in their `/instructor/questions` queue); Platform Admins also see that queue | No | **H**: the queue exists, but nobody is told |
| 17 | Instructor answers a question | `instructor.questions.tsx` action (`:188`, `intent=reply`) → `createComment` (`:118`); or a reply from the lesson page by staff | Instructor (or Platform Admin) | **Student** who asked | No | **H** |
| 18 | Reply to a comment by another Student | lesson action, `intent=create-comment` with `parentId` | Student | Author of the parent comment; other repliers on the thread | No | M |
| 19 | Comment removed by staff (moderation) | lesson action, `intent=delete-comment` → `deleteComment(…, isStaff)` (`:459`); staff may delete others' comments | Instructor or Platform Admin | Comment author | No | L–M |
| 20 | Question unanswered for 3+ days | Only visual: `STALE_AFTER_DAYS = 3` (`instructor.questions.tsx:160`), no event | System (time) | Instructor | No | M; needs a scheduled check |

### Quizzes

| # | Event | Where | Who acts | Affected | Email today | Value |
| --- | --- | --- | --- | --- | --- | --- |
| 21 | Quiz attempt submitted (pass/fail stored) | lesson action, `intent=submit-quiz` → `computeResult` (`:531`), inserts `quizAttempts` | Student | Instructor | No | L: the Student sees the result inline |
| 22 | Quiz replaced or deleted, which **silently deletes every Student's attempts and answers** | `instructor.$courseId.lessons.$lessonId.quiz.tsx` action, `save-quiz` / `delete-quiz` → `deleteQuiz` (`:201`) | Instructor | Students with attempts on that quiz | No | M: Students lose a pass with no warning |

### Course and content changes

| # | Event | Where | Who acts | Affected | Email today | Value |
| --- | --- | --- | --- | --- | --- | --- |
| 23 | Course status changed by its Instructor (Draft / Published / Archived) | `instructor.$courseId.tsx` action, `intent=update-status` → `updateCourseStatus` (`:154`) | Instructor | Enrolled Students (archived); Platform Admins (newly published) | No | M |
| 24 | Course status changed by a Platform Admin (e.g. unpublished or archived) | `admin.courses.tsx` action (`:120`, `intent=update-status`) → `updateCourseStatus` (`:76`) | Platform Admin | **Instructor** who owns it; enrolled Students | No | **H** for the Instructor: someone else changed their course |
| 25 | Lesson added to a course | `instructor.$courseId.tsx` action, `add-lesson` → `createLesson` (`:265`) | Instructor | Enrolled Students | No | M ("new content") |
| 26 | Lesson or module deleted (with its progress) | same action, `delete-lesson` / `delete-module` → `deleteLesson` (`:304`), `deleteModule` (`:236`) | Instructor | Enrolled Students | No | L |
| 27 | Lesson content edited | `instructor.$courseId.lessons.$lessonId.tsx` action → `updateLesson` (`:66`) | Instructor | Enrolled Students | No | L |
| 28 | Course price or PPP setting changed | `instructor.$courseId.tsx` action, `update-price` / `update-ppp-enabled` | Instructor | none enrolled; Platform Admins at most | No | L |
| 29 | Course rated | `courses.$slug.tsx` action (`:453`) → `rateCourse` (`:330`) | Student | Instructor | No | M |
| 30 | Course created (as Draft) | `instructor.new.tsx` action (`:112`) → `createCourse` (`:46`) | Instructor | Platform Admins | No | L |

### Users and roles

| # | Event | Where | Who acts | Affected | Email today | Value |
| --- | --- | --- | --- | --- | --- | --- |
| 31 | User's role changed (Student / Instructor / Platform Admin) | `admin.users.tsx` action (`:98`, `intent=update-role`) → `updateUserRole` (`:61`) | Platform Admin | The user whose role changed | No | **H**: it changes what they can do; security-relevant |
| 32 | User's name or email edited by a Platform Admin | `admin.users.tsx` action, `intent=update-user` → `updateUser` | Platform Admin | That user | No | M: an email change is security-relevant |
| 33 | New user signed up | `signup.tsx` action (`:41`) | the new user | Platform Admins | No | L |

**Not events:** `mark-complete` (lesson completion, `courses.$slug.lessons.$lessonId.tsx:218`) and `api.video-tracking.ts` record only the Student's own progress. Course completion is never computed as an event. Team membership has no actions beyond the Team Admin row created at purchase. `/team` and `/instructor/$courseId/students` are read-only.

## Summary

- **33 candidate events**: 30 that the code produces today, plus 3 the glossary or rules imply but the code has no event for (#6 Issued Refund, #7 Failed Refund, #8 eligibility lapsing).
- **Strongest v1 candidates (H):** Refund Request raised → Platform Admins (#1, #2); approved/declined → buyer (#3–#5, mirroring the existing emails); Seat claimed → Team Admin (#11); question asked → Instructor (#16); question answered → Student (#17); Platform Admin changes a course's status → Instructor (#24); role changed → user (#31). #6/#7 become H once Refunds are actually issued.
- **Emails today:** only #1/#2 (buyer's confirmation) and #3–#5 (decision to buyer). No email reaches a Platform Admin, Instructor or Team Admin.

## Terms the glossary doesn't name yet

- **Question / Answer / Reply / Comment.** The code and the Instructor UI call top-level comments "questions" and staff replies "answers" (`instructor.questions.tsx`). None of these are glossary terms.
- **Quiz, Quiz Attempt, pass/fail.**
- **Course status (Draft / Published / Archived), Lesson, Module, course Rating.**
- **Role change**, and the user-level roles themselves as stored (`UserRole.Admin` = Platform Admin).
- **Seat on hold.** The glossary describes it under Open Refund Request ("Unclaimed Seats can't be claimed") but doesn't name it; the code calls it `"on_hold"`. It also has no term for a refunded Unclaimed Seat (`coupons.refundedAt`).
- **Team.** The `teams` / `team_members` tables exist, but the glossary only has Team Admin and Team Licence.
- **Pending / Issued / Failed Refund** are the reverse case: named in the glossary, absent from the code.
- Code naming drift: the glossary says to avoid "Coupon/Code" for Seat, but the code uses `coupons`, `redeemCoupon` and `/redeem/$code`.
