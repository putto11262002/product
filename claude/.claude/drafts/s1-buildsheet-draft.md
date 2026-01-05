# Build Sheet: S-1 - Photographer Experience

**Slice Key:** S-1
**Maturity Tag:** mvp
**Status:** planned

---

## Build Sheet Meta

### Key Decisions

1. **Background Upload Pattern**: Immediate background uploads (no confirmation step) — per user feedback
2. **Face Detection Async**: Runs asynchronously after upload, with status UI
3. **Session Persistence**: Sessions persist across browser restarts (per FR-2)
4. **QR Code Generation**: Links to selfie search landing page (per FR-25)
5. **PDPA Consent Gating**: Signup blocked until photographer confirms consent (per FR-21)

### Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Face detection latency for large batches | High | Progress indicators, background processing, clear expectations |
| Upload performance on slow connections | Medium | Retry logic, per-file progress |
| Payment provider integration complexity | High | Error handling, reconciliation fallback |
| HEIC/WebP browser compatibility | Medium | Validation warnings, fallback handling |
| Session security vs. UX tradeoff | Medium | TBD during implementation |

---

## Stories

### US-1: Photographer creates account

**Title:** First-time photographer signs up with social login or email

**Acceptance Criteria:**
- [ ] Can choose Google login, LINE login, or email signup
- [ ] Social login creates account automatically on return
- [ ] Email signup sends verification code, validates, creates account
- [ ] PDPA consent required before signup completes
- [ ] Failed social login shows fallback to email
- [ ] Invalid code shows error with resend option

**Requirements:** FR-1, FR-21, FR-2

**Tasks:**

| Category | Task |
|----------|------|
| data | Photographer account schema |
| data | Session schema |
| data | Consent record schema |
| backend | Social login handlers (Google, LINE per FR-1) |
| backend | Email verification flow |
| backend | Session management |
| backend | PDPA consent validation and storage |
| backend | Rate limiting for verification requests |
| frontend | Signup page with auth options |
| frontend | Email verification form |
| frontend | PDPA consent component |
| frontend | Error states for auth failures |
| tests | Test social login creates account and session |
| tests | Test email verification flow end-to-end |
| tests | Test signup blocked without PDPA consent |
| telemetry | Track signup method chosen |
| telemetry | Track PDPA consent acceptance rate |

---

### US-2: Returning photographer signs in

**Title:** Session persists and auto-restores on return visits

**Acceptance Criteria:**
- [ ] Valid session redirects to dashboard immediately
- [ ] Expired session redirects to login with message
- [ ] Session auto-refreshes on activity
- [ ] Session persists across browser restarts
- [ ] Logout clears session and redirects to login

**Requirements:** FR-2

**Tasks:**

| Category | Task |
|----------|------|
| data | Session persistence schema |
| data | Session expiry rules (TBD) |
| backend | Session validation middleware |
| backend | Session refresh logic |
| backend | Logout endpoint |
| frontend | Session check on app initialization |
| frontend | Automatic session refresh |
| frontend | Handle session expiry gracefully |
| tests | Test valid session auto-restores |
| tests | Test session persists across browser restart |
| tests | Test logout clears session |
| telemetry | Track session duration |
| telemetry | Monitor session refresh success rate |

---

### US-3: Photographer views dashboard

**Title:** Dashboard displays credit balance, events, and quick actions

**Acceptance Criteria:**
- [ ] Shows credit balance with expiry breakdown
- [ ] Shows event list with photo counts
- [ ] "Create Event" and "Buy Credits" buttons prominent
- [ ] Empty state for new photographers
- [ ] Loads within 2 seconds (p95)

**Requirements:** FR-20

**Tasks:**

| Category | Task |
|----------|------|
| data | Credit transaction schema (photographer_id, amount, expires_at) |
| data | Event summary view (event_id, name, photo_count) |
| backend | Dashboard data endpoint (credits + events) |
| backend | Credit balance calculation with FIFO expiry |
| backend | Event list with photo counts aggregation |
| frontend | Dashboard layout component |
| frontend | Credit balance display with expiry |
| frontend | Event list with photo count cards |
| frontend | Empty state for no events |
| frontend | Skeleton loading placeholders |
| tests | Test dashboard loads with correct data |
| tests | Test empty state for new photographers |
| tests | Test dashboard loads within 2s |
| telemetry | Track dashboard load time (p50, p95) |
| telemetry | Track CTA click rates |

---

### US-4: Photographer purchases credits

**Title:** Select and complete credit package purchase

**Acceptance Criteria:**
- [ ] View available credit packages with pricing
- [ ] Package selection opens payment flow
- [ ] Payment completion adds credits immediately
- [ ] Payment declined shows error with retry option
- [ ] Receipt/confirmation shown after success

**Requirements:** FR-4, FR-5

**Tasks:**

| Category | Task |
|----------|------|
| data | Credit package schema (id, name, credit_amount, price_thb) |
| data | Payment transaction schema (id, photographer_id, amount, status) |
| backend | List credit packages endpoint |
| backend | Payment provider SDK integration |
| backend | Initiate payment endpoint |
| backend | Payment webhook handler |
| backend | Credit allocation on successful payment |
| backend | Daily reconciliation job for stuck payments |
| frontend | Credit package selection page |
| frontend | Payment provider checkout integration |
| frontend | Handle payment redirect return |
| frontend | Success confirmation with new balance |
| tests | Test payment flow end-to-end |
| tests | Test credits added after payment |
| tests | Test declined payment shows retry |
| telemetry | Track package selection distribution |
| telemetry | Monitor payment success/decline rates |

---

### US-5: Photographer creates event

**Title:** Create event with name and optional dates

**Acceptance Criteria:**
- [ ] Enter event name (required)
- [ ] Optionally add event start date
- [ ] Event appears in dashboard immediately
- [ ] Unique event code generated
- [ ] QR code generated and downloadable
- [ ] Face detection index initialized

**Requirements:** FR-6, FR-25

**Tasks:**

| Category | Task |
|----------|------|
| data | Event schema |
| data | Face detection index schema |
| backend | Create event endpoint |
| backend | Unique event code generation |
| backend | QR code image generation |
| backend | Initialize face detection index |
| backend | Retry logic for index creation failures |
| frontend | Event creation form |
| frontend | Client-side validation |
| frontend | QR code preview after creation |
| tests | Test event created with name and date |
| tests | Test event code uniqueness |
| tests | Test QR code generated correctly |
| telemetry | Track event creation rate |
| telemetry | Monitor index initialization latency |

---

### US-6: Photographer downloads QR code

**Title:** QR code links to selfie search and is downloadable

**Acceptance Criteria:**
- [ ] QR code displayed on event card
- [ ] Downloadable in PNG format
- [ ] Scans successfully in mobile camera apps
- [ ] Opens selfie search page for correct event

**Requirements:** FR-25

**Tasks:**

| Category | Task |
|----------|------|
| backend | QR code generation with event URL |
| backend | QR code download endpoint |
| frontend | Display QR code on event card |
| frontend | Download button for QR code |
| frontend | QR code preview modal |
| tests | Test QR code contains correct URL |
| tests | Test QR code scans in iOS/Android |
| tests | Test download saves correct file |
| telemetry | Track QR code download rate |

---

### US-7: Photographer uploads photos

**Title:** Background photo upload with immediate processing (Google Drive style)

**Acceptance Criteria:**
- [ ] Drag-and-drop and file picker supported
- [ ] Accepts JPEG, PNG, HEIC, WebP (max 5MB each per FR-7)
- [ ] Upload starts immediately (no confirmation)
- [ ] Can add more files while uploading
- [ ] Per-file progress indicators
- [ ] Failed uploads retry automatically
- [ ] 100 photos upload in <5 minutes on 3Mbps (per NFR-3)

**Requirements:** FR-7, NFR-3

**Tasks:**

| Category | Task |
|----------|------|
| data | Photo schema |
| backend | Direct-to-storage upload mechanism |
| backend | File validation (type, size per FR-7) |
| backend | Upload completion handling |
| backend | Automatic retry logic |
| frontend | Event selection dropdown |
| frontend | Drag-and-drop zone |
| frontend | File picker with multi-select |
| frontend | Client-side validation |
| frontend | Background upload queue (concurrency TBD) |
| frontend | Per-file progress bars |
| frontend | Automatic retry with backoff |
| tests | Test drag-and-drop selection |
| tests | Test validation rejects invalid files |
| tests | Test upload starts immediately |
| tests | Test 100 photos in <5 min on 3Mbps |
| telemetry | Track upload batch sizes |
| telemetry | Monitor upload success/failure rates |

---

### US-8: Face detection processes photos

**Title:** Automatic face detection and indexing after upload

**Acceptance Criteria:**
- [ ] Starts automatically after upload completes
- [ ] Shows processing status ("45/100 processed")
- [ ] Photos with no faces accepted but excluded from index
- [ ] Detection errors retry automatically
- [ ] Face count badge on each photo
- [ ] 95%+ accuracy on clear photos (per NFR-4)

**Requirements:** FR-9, NFR-4

**Tasks:**

| Category | Task |
|----------|------|
| data | Face detection job schema |
| data | Face index storage schema |
| backend | Face detection service integration |
| backend | Background job to process photos |
| backend | Store detected faces in index |
| backend | Retry logic for detection errors |
| backend | Processing status endpoint |
| frontend | Processing status component |
| frontend | Status updates (mechanism TBD) |
| frontend | Face count badges on thumbnails |
| tests | Test detection triggered after upload |
| tests | Test photos with no faces handled |
| tests | Test 95% accuracy on sample set |
| telemetry | Track detection latency |
| telemetry | Monitor detection success/failure rates |

---

### US-9: Photographer views photo gallery

**Title:** Event gallery displays photos with face counts

**Acceptance Criteria:**
- [ ] Grid of photo thumbnails
- [ ] Face count badges after processing
- [ ] "Processing" indicator on pending photos
- [ ] Click thumbnail to view full-size
- [ ] Pagination or infinite scroll
- [ ] Updates as photos finish processing

**Requirements:** FR-9

**Tasks:**

| Category | Task |
|----------|------|
| data | Thumbnail generation (resize on upload) |
| backend | Event photos endpoint with face counts |
| backend | Pagination support (50 per page) |
| frontend | Photo gallery grid |
| frontend | Face count badges |
| frontend | Processing indicators |
| frontend | Lightbox for full-size view |
| frontend | Infinite scroll or pagination |
| tests | Test gallery displays photos |
| tests | Test face counts accurate |
| tests | Test pagination works |
| telemetry | Track gallery load time |

---

## Summary

**9 Stories** covering:
- Authentication & Onboarding (US-1, US-2)
- Dashboard & Credits (US-3, US-4)
- Event Management (US-5, US-6)
- Photo Upload & Processing (US-7, US-8, US-9)

**Recommended Implementation Order:** US-1 → US-2 → US-3 → US-4 → US-5 → US-6 → US-7 → US-8 → US-9
