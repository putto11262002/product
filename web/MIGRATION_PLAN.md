# Product-Web Routing Migration Plan

## Current State Analysis

### Current Architecture
- **Routing**: Hash-based (`#/dashboard`, `#/requirements`, etc.)
- **Product Selection**: Via sidebar switcher → stored in `localStorage.getItem("product-web.productId")`
- **Initiative Selection**: Via sidebar switcher → stored in `localStorage.getItem("product-web.initiativeId.${productId}")`
- **URL Structure**: No product/initiative context in URL
- **Navigation**: `useHashNav()` hook manages view switching

### Current Flow
1. User opens app at `/` → `#/dashboard`
2. User selects product from sidebar → stores in localStorage
3. User selects initiative from sidebar → stores in localStorage (per product)
4. User navigates between views → hash changes (`#/requirements`, etc.)
5. State persists via localStorage on page refresh

---

## Desired State

### New Architecture
- **Routing**: Path-based with product context: `/{productId}/{view}`
- **Product Selection**: At root level, before entering product context
- **Initiative Selection**: Via sidebar switcher within product context
- **URL Structure**: Product ID always in URL, initiative selected via switcher
- **Navigation**: Product context is explicit in URL

### New URL Structure
```
/                           → Product selection page
/{productId}                → Dashboard (default view) with selected product
/{productId}/dashboard      → Dashboard view
/{productId}/brief          → Product Brief view
/{productId}/requirements   → Requirements view
/{productId}/workflows      → Workflows view
/{productId}/slices         → Slices view
/{productId}/build-sheets   → Build Sheets view
/{productId}/decisions      → Decisions view
```

### New Flow
1. User opens app at `/` → Shows product selection page
2. User selects product → Navigate to `/{productId}/dashboard`
3. Product context loaded, initiative switcher appears in sidebar
4. User selects initiative from sidebar → stores in localStorage (per product)
5. User navigates between views → URL changes to `/{productId}/{view}`
6. Direct URL access works: `/{productId}/requirements` loads product context first

---

## Migration Plan

### Phase 1: Add Product Selection Page
**Files to create:**
- `src/pages/ProductSelection.tsx` - Product list/grid with selection

**Changes:**
- Create new component with product list
- Show product cards/items with name, description
- Include "Create Product" action
- On selection → navigate to `/{productId}/dashboard`

### Phase 2: Update Routing System
**Files to modify:**
- `src/App.tsx` - Main routing logic

**Changes:**
1. Replace `useHashNav()` with path-based routing
2. Create new `useProductRouter()` hook:
   ```tsx
   function useProductRouter() {
     const path = window.location.pathname;
     const [productId, view] = parseRoute(path);

     const navigate = (view: ViewKey) => {
       window.history.pushState({}, '', `/${productId}/${view}`);
     };

     return { productId, view, navigate };
   }
   ```
3. Add route parsing logic:
   ```tsx
   function parseRoute(path: string): [string | null, ViewKey] {
     const parts = path.split('/').filter(Boolean);
     if (parts.length === 0) return [null, 'dashboard'];
     const productId = parts[0];
     const view = (parts[1] || 'dashboard') as ViewKey;
     return [productId, view];
   }
   ```

### Phase 3: Conditional Rendering
**Files to modify:**
- `src/App.tsx` - Root component

**Changes:**
```tsx
function App() {
  const { productId, view, navigate } = useProductRouter();

  // No product in URL → show product selection
  if (!productId) {
    return <ProductSelection onSelect={(id) => navigate to /${id}/dashboard} />;
  }

  // Product in URL → show main app with product context
  return <MainApp productId={productId} view={view} navigate={navigate} />;
}
```

### Phase 4: Remove Product Switcher from Sidebar
**Files to modify:**
- `src/App.tsx` - Sidebar section
- `src/components/project-switcher.tsx` - May be deprecated

**Changes:**
1. Remove `<ProjectSwitcher>` from sidebar
2. Keep `<InitiativeSwitcher>` only
3. Add product name/context indicator at top of sidebar (read-only)
4. Add "Switch Product" button that navigates back to `/`

### Phase 5: Update State Management
**Files to modify:**
- `src/App.tsx` - Product/initiative loading logic

**Changes:**
1. Remove `selectedProductId` state → get from URL
2. Load product data based on URL `productId` param
3. Keep initiative selection in localStorage (per product)
4. Add error handling for invalid product IDs in URL

### Phase 6: Handle Direct URL Access
**Changes:**
1. On mount, check if productId exists in URL
2. If yes, fetch product data
3. If product not found → redirect to `/` with error toast
4. Load initiative from localStorage for that product
5. Load data for current view

### Phase 7: Update Navigation Links
**Files to modify:**
- `src/App.tsx` - Sidebar nav items

**Changes:**
- Update all `navigate(view)` calls to include product context
- Ensure all navigation maintains `/{productId}/{view}` pattern

### Phase 8: Migrate localStorage Keys (Optional)
**Backward compatibility:**
- Keep reading old `product-web.productId` for migration
- If found and no URL, redirect to `/{productId}/dashboard`
- Clean up old key after successful migration

---

## Implementation Steps (Order)

### Step 1: Create Product Selection Page ✅
- New component with product list
- Test in isolation

### Step 2: Add New Router Hook ✅
- Implement `useProductRouter()`
- Test route parsing
- Keep old `useHashNav()` temporarily

### Step 3: Add Conditional Root ✅
- If no product in URL → ProductSelection
- If product in URL → MainApp
- Test both flows

### Step 4: Update MainApp to Use New Router ✅
- Replace `useHashNav()` with `useProductRouter()`
- Update navigation calls
- Test all views

### Step 5: Remove Product Switcher ✅
- Remove from sidebar
- Add product context indicator
- Add "Switch Product" button

### Step 6: Update State Loading ✅
- Load product based on URL
- Handle invalid product IDs
- Test direct URL access

### Step 7: Clean Up ✅
- Remove old routing code
- Remove unused components
- Update tests

---

## Rollback Plan

If issues arise:
1. Keep old `useHashNav()` code in git history
2. Can revert by:
   - Restoring hash-based routing
   - Re-adding product switcher
   - Reverting state management changes

---

## Testing Checklist

- [ ] Product selection page loads at `/`
- [ ] Selecting product navigates to `/{productId}/dashboard`
- [ ] All views accessible via URL: `/{productId}/requirements`, etc.
- [ ] Initiative switcher works within product context
- [ ] Direct URL access works (e.g., sharing links)
- [ ] Invalid product ID redirects to `/`
- [ ] Browser back/forward buttons work correctly
- [ ] Page refresh maintains state
- [ ] localStorage migration works for existing users
- [ ] "Switch Product" button returns to `/`

---

## Breaking Changes

1. **URL Structure**: Old hash URLs (`#/dashboard`) won't work
2. **Bookmarks**: Users need to re-bookmark pages
3. **Shared Links**: Old links will redirect to product selection

## Benefits

1. **Clearer Context**: Product always visible in URL
2. **Better UX**: Explicit product selection step
3. **Shareable Links**: URLs contain full context
4. **SEO-Ready**: Path-based routing (if needed later)
5. **Simpler State**: Product context from URL, not localStorage

---

## Timeline Estimate

- Phase 1-2: 2-3 hours
- Phase 3-4: 2-3 hours
- Phase 5-6: 3-4 hours
- Phase 7-8: 1-2 hours
- Testing: 2-3 hours

**Total: ~12-17 hours**
