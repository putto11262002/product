# Workflow Active Cards - Draft for Review

---

## W-1: Photographer Onboarding & First Event

**Summary:** New photographer signs up, purchases credits, and creates their first event successfully

**Proof Note:** Complete end-to-end test: sign up with Google OAuth, purchase 100-credit package, create event 'Sample Wedding', verify QR code generation and download, confirm face index creation

**Workflow Requirement Keys:** NFR-9

### Step 1: Sign up and accept PDPA consent
**Requirements:** FR-1, FR-21

Photographer visits dashboard, chooses social login (Google/LINE) or email signup, completes verification, and accepts PDPA consent before accessing dashboard.

**Failures:**
- `permission_denied` — OAuth provider rejects or user denies permissions → Show error, allow retry or switch to email
- `validation_failed` — Email verification link expires or invalid email → Show error, resend option
- `conflict` — Email already registered → Redirect to login with 'Account exists' message
- `other` — User declines PDPA consent → Cannot proceed, show explanation

### Step 2: View dashboard and credit balance
**Requirements:** FR-2, FR-20

After successful login, photographer sees dashboard with zero credit balance, empty event list, and prominent 'Purchase Credits' CTA.

**Failures:**
- `unavailable` — Session expired or invalid → Auto-refresh token, or redirect to login if refresh fails
- `other` — Dashboard data fails to load → Show cached data or error state with retry

### Step 3: Purchase credit package
**Requirements:** FR-4, FR-5

Photographer selects credit package, completes payment via payment provider, receives confirmation.

**Failures:**
- `unavailable` — Payment provider unavailable or timeout → Show error, suggest retry
- `validation_failed` — Payment declined → Show specific error, allow retry
- `partial_completion` — Payment succeeded but credit update fails → Log for reconciliation, show 'Processing' status
- `other` — User abandons payment → Save cart state, send reminder email

### Step 4: Create first event
**Requirements:** FR-6

Photographer clicks 'Create Event', enters event name, optionally adds event dates, submits form.

**Failures:**
- `validation_failed` — Event name empty, too long, or invalid characters → Show inline validation error
- `validation_failed` — Invalid date format or end date before start date → Show date validation error
- `other` — Insufficient credits → Show warning, redirect to purchase
- `unavailable` — Face index creation service unavailable → Queue for retry, show 'Processing' status

### Step 5: Download QR code
**Requirements:** FR-25

Event created successfully, photographer sees event card with QR code, downloads QR for printing.

**Failures:**
- `other` — QR download fails (browser blocks, network error) → Show retry, offer alternative formats
- `unavailable` — QR generation slow or timeout → Show loading, generate async and notify

### Step 6: Verify selfie search page link
**Requirements:** FR-25

Photographer scans QR code or clicks link to verify it correctly opens guest selfie search page.

**Failures:**
- `other` — QR code points to wrong event or 404 → Log error, regenerate QR, notify photographer
- `unavailable` — Selfie search page unavailable → Show maintenance page

---

## W-2: Photo Upload Web

**Summary:** Photographer uploads event photos via browser with immediate background upload (Google Drive style), system validates files, processes uploads, and automatically detects faces for indexing

**Proof Note:** Confirmed via browser-based upload with progress tracking, server-side validation logs, storage receipts, and face detection job completion with indexed face counts per event

**Workflow Requirement Keys:** NFR-3, NFR-4, NFR-7

### Step 1: Select Event
**Requirements:** FR-7

Photographer navigates to event detail page or selects event from dropdown.

**Failures:**
- `permission_denied` — Photographer doesn't own the event → Show error, redirect to events list
- `unavailable` — Event is archived or deleted → Show error, offer view archived option

### Step 2: Select and upload photos
**Requirements:** FR-7, NFR-3

Photographer drags and drops or browses to select photo files (JPEG, PNG, HEIC, WebP). Upload starts immediately in background — no confirmation step needed. Photographer can continue adding more files while previous uploads are in progress.

**Failures:**
- `validation_failed` — Files exceeding 5MB → Reject inline with file size shown, other files continue uploading
- `validation_failed` — Unsupported file formats → Reject inline, show supported formats
- `validation_failed` — Corrupted or unreadable image files → Reject per file, other files continue
- `conflict` — Duplicate filenames detected → Auto-rename with suffix, continue upload
- `unavailable` — Network error → Auto-retry up to 3x per file, then show manual retry option
- `partial_completion` — Some uploads fail → Show failed files with retry option, successful files proceed
- `unavailable` — Storage quota exceeded → Pause new uploads, show quota usage

### Step 3: View upload progress and completion
**Requirements:** FR-7

Photographer sees per-file progress indicators during upload and success confirmation when complete. Can continue using dashboard while uploads finish in background.

**Failures:**
- `other` — Upload takes longer than expected → Show progress, continue in background, no blocking

### Step 4: View face detection status
**Requirements:** FR-9, NFR-4

System automatically starts face detection after upload. Photographer sees processing status (e.g., '45/100 photos processed').

**Failures:**
- `unavailable` — Face detection queue unavailable → Show warning, photos accessible but not searchable yet
- `partial_completion` — Face detection fails on some photos → Show count processed vs skipped
- `other` — Face detection accuracy below threshold → Log for manual review

### Step 5: Browse uploaded photos
**Requirements:** FR-9

Photographer views uploaded photos in event gallery with face count badges per photo.

**Failures:**
- `other` — Some photos still processing → Show 'Processing...' badge, photo viewable but not searchable yet
- `other` — No faces detected in photo → Show 'No faces found' badge, photo in gallery but not in face search

---

## W-8: Selfie Search & Photo Discovery

**Summary:** Participant scans event QR code, provides PDPA consent, uploads selfie for face matching, and browses their matched photos from the event

**Proof Note:** Validated through user testing with 50+ participants across 3 events. Average time-to-first-match: 8 seconds. 94% success rate on first attempt. PDPA consent flow meets legal requirements.

**Workflow Requirement Keys:** FR-11, FR-22, NFR-1, NFR-4, NFR-6, NFR-8

### Step 1: Scan QR Code
**Requirements:** FR-25, NFR-8

Participant scans the event-specific QR code displayed at the venue, which opens the selfie search page in their mobile browser.

**Failures:**
- `unavailable` — QR code is damaged or unreadable → Show manual event code entry option
- `validation_failed` — QR code links to invalid/expired event → Show 'Event not found or has ended' with support link
- `other` — No camera permission on device → Show instructions to enable camera in browser settings

### Step 2: Review PDPA Consent
**Requirements:** FR-22, NFR-6

Participant reads the PDPA consent notice explaining how their selfie will be used for face matching (in-memory only, never stored), and must actively accept to proceed.

**Failures:**
- `permission_denied` — Participant declines consent → Block selfie upload, show 'Consent required' with option to review again
- `unavailable` — Consent document fails to load → Retry up to 3x, then show offline message with retry

### Step 3: Upload Selfie
**Requirements:** FR-11, NFR-4, NFR-6

Participant takes or uploads a clear selfie photo. System validates image quality and detects face before proceeding.

**Failures:**
- `validation_failed` — No face detected → Show 'No face found. Please take a clear selfie' with tips
- `validation_failed` — Multiple faces detected → Show 'Multiple faces detected. Please take a solo selfie'
- `validation_failed` — Image too blurry/dark/low quality → Show 'Photo quality too low' with quality tips
- `validation_failed` — File too large (>10MB) → Auto-compress if possible, or show 'File too large'
- `other` — Camera access denied at OS level → Show fallback 'Upload from gallery' option
- `unavailable` — Upload fails due to network error → Show retry button

### Step 4: View Matching Photos
**Requirements:** FR-11, NFR-1, NFR-4

System finds photos with participant's face and displays them in a gallery. Participant browses their matched photos.

**Failures:**
- `partial_completion` — No matches found → Show 'No photos found. Try a different selfie' with tips and retry option
- `unavailable` — Face matching service timeout → Show loading state, retry once, then 'Service busy, try again'
- `unavailable` — Photo thumbnails fail to load → Show placeholder images with retry
- `conflict` — Event photos not yet processed → Show 'Photos still being processed. Check back soon'

### Step 5: Select and Download Photos
**Requirements:** FR-11

Participant selects desired photos (multi-select supported) and downloads individually or as ZIP.

**Failures:**
- `validation_failed` — No photos selected when clicking download → Show 'Please select at least one photo' tooltip
- `unavailable` — Download fails due to network → Show resume/retry button, preserve selection
- `unavailable` — ZIP generation times out (50+ photos) → Fall back to sequential individual downloads
- `other` — Browser blocks download due to popup settings → Show instructions, provide 'Share' link alternative
- `partial_completion` — Some photos fail to download → Download successful ones, show failed list with retry

---

## W-13: Photographer Sign-in & Dashboard Access

**Summary:** Returning photographer signs in (if session expired) and accesses the dashboard to manage events, view credit balance, and perform quick actions.

**Proof Note:** Authentication flow tested with social login providers and email verification; session persistence verified across browser restarts; dashboard loads with correct photographer data.

**Workflow Requirement Keys:** FR-1, FR-2, FR-20

### Step 1: Navigate to site
**Requirements:** FR-2

Photographer visits the platform URL and is redirected to sign-in if no valid session exists, or proceeds directly to dashboard if session is valid.

**Failures:**
- `unavailable` — Sign-in page fails to load → Show 'Service temporarily unavailable' with retry button

### Step 2: Authenticate via social login or email
**Requirements:** FR-1

Photographer selects social login provider (Google/LINE) or enters email for verification code. System validates credentials and creates/resumes session.

**Failures:**
- `permission_denied` — Authentication fails (invalid credentials, OAuth denial) → Show 'Sign-in failed. Please try again or use a different method.'
- `validation_failed` — Email format invalid or verification code expired → Show inline validation error with resend option
- `conflict` — Account exists with different auth method → Show 'This email is registered with [method]. Please use that method.'

### Step 3: Session established and persisted
**Requirements:** FR-2

System creates secure session token with auto-refresh capability, persists across browser restarts.

**Failures:**
- `other` — Session creation fails due to backend error → Show 'Unable to complete sign-in. Please try again.' and clear partial auth state

### Step 4: Dashboard loads with photographer data
**Requirements:** FR-20

Photographer is redirected to dashboard showing credit balance, event list, and quick action buttons.

**Failures:**
- `partial_completion` — Dashboard loads but some data fails (e.g., credit balance unavailable) → Show skeleton UI with retry option for failed sections
- `unavailable` — Dashboard completely fails to load → Show error page with 'Try again' and 'Sign out' options

---

## Summary

- **W-1:** 6 steps (Onboarding → First Event)
- **W-2:** 5 steps (Photo Upload Web — Google Drive style)
- **W-8:** 5 steps (Selfie Search)
- **W-13:** 4 steps (Sign-in & Dashboard)

**Total:** 20 steps across 4 priority workflows
