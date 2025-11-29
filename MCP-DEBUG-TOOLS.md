# MCP Debug Helper Tools

## Overview

Extended CSS Agent with MCP-style debugging tools to prevent the "2-hour back-and-forth" problem identified in the Match Simulation RCA.

## The RCA Problem Summary

**What Went Wrong:**
- Agent kept **guessing** (data corruption, stale state)
- Agent didn't **trace actual flow** (Continue → mount → useEffect → simulation)
- Agent didn't **snapshot state** (fixtures.json before/after)
- Agent **claimed success prematurely** without validating runtime
- Agent **violated process** (killed servers, interrupted terminals)

**What Should Have Happened:**
1. Trace UI event → component mount → side effect → API call → state mutation
2. Snapshot JSON files before/after critical actions
3. Assert no API calls before user action
4. Test the EXACT flow (not isolated units)
5. Validate runtime behavior, not just test results

## How To Use These Tools

### Tool 1: `@css trace flow`

**Purpose:** Trace the actual execution flow from user action to state mutation

**Usage:**
```
@css trace flow from Continue button to match simulation
```

**What It Does:**
1. Searches for button click handlers (`onClick`, `handleContinue`)
2. Traces component mounts and useEffects
3. Identifies API calls (fetch, axios)
4. Shows data mutations (setState, file writes)
5. Creates execution timeline

**Output:**
```
📍 Flow Trace: Continue → Match Simulation

1. User clicks: "Continue" button
   ├─ File: PreMatchDialog.tsx:45
   ├─ Handler: handleContinue()
   └─ Action: navigate('/match')

2. Component mounts: <MatchSimulation>
   ├─ File: MatchSimulation.tsx:12
   ├─ useEffect triggered (line 25)
   └─ ⚠️  AUTO-TRIGGERS: simulateMatch() ← PROBLEM!

3. API called: POST /api/simulate-match
   ├─ File: MatchSimulation.tsx:28
   ├─ Triggered by: useEffect (mount)
   └─ ⚠️  No user interaction!

4. State mutated: fixtures.json
   ├─ File: fixtures.json
   ├─ Changed: fixtures[0].played = true
   └─ ⚠️  Mutation before user action!

🔴 ISSUE DETECTED:
Simulation triggered on mount, not on user action
```

---

### Tool 2: `@css snapshot before/after [action]`

**Purpose:** Capture JSON file states before and after critical actions

**Usage:**
```
@css snapshot before "Kick Off" and after in fixtures.json
```

**What It Does:**
1. Records file state before action
2. Waits for action to complete
3. Records file state after action
4. Shows diff with exact changes

**Output:**
```
📸 Snapshot: fixtures.json

BEFORE "Kick Off" (timestamp: 10:30:45):
{
  "fixtures": [
    {
      "id": 1,
      "homeTeam": "Manchester United",
      "awayTeam": "Liverpool",
      "played": false,        ← NOT PLAYED
      "homeScore": null,
      "awayScore": null
    }
  ]
}

AFTER "Kick Off" (timestamp: 10:30:47):
{
  "fixtures": [
    {
      "id": 1,
      "homeTeam": "Manchester United",
      "awayTeam": "Liverpool",
      "played": true,         ← NOW PLAYED ✅
      "homeScore": 2,
      "awayScore": 1
    }
  ]
}

✅ Expected mutation occurred
```

---

### Tool 3: `@css assert no API calls before [event]`

**Purpose:** Verify no side effects occur before explicit user action

**Usage:**
```
@css assert no API calls before "Kick Off" button click
```

**What It Does:**
1. Monitors network activity
2. Checks logs for API calls
3. Validates no endpoints hit before user event
4. Flags premature mutations

**Output:**
```
🔍 Assertion: No API calls before "Kick Off"

Timeline:
10:30:40 - Component mounted: <MatchSimulation>
10:30:41 - ⚠️  API CALL DETECTED: POST /api/simulate-match
10:30:41 - ❌ ASSERTION FAILED!

🔴 VIOLATION:
API called 0.5s BEFORE user clicked "Kick Off"

Root cause: useEffect auto-triggers simulation
Location: MatchSimulation.tsx:25
```

---

### Tool 4: `@css check state consistency`

**Purpose:** Validate data files match expected state at any point

**Usage:**
```
@css check fixtures.json matches "no played matches" on Continue
```

**What It Does:**
1. Reads current file state
2. Compares to expected condition
3. Reports discrepancies
4. Identifies premature mutations

**Output:**
```
🔍 State Check: fixtures.json

Expected: No played matches after Continue
Actual:
  - fixtures[0].played = true ❌ (should be false)
  - fixtures[1].played = false ✅
  - fixtures[2].played = false ✅

🔴 INCONSISTENCY DETECTED:
First fixture already marked played!

Possible causes:
1. Auto-simulation on mount
2. Race condition (double mount)
3. Stale data from previous game
```

---

### Tool 5: `@css validate test covers exact flow`

**Purpose:** Ensure tests match the actual user journey, not isolated components

**Usage:**
```
@css validate test covers: Continue → Wait for screen → Kick Off → Simulate
```

**What It Does:**
1. Analyzes test file
2. Maps test steps to actual UI flow
3. Identifies gaps in coverage
4. Suggests missing assertions

**Output:**
```
🧪 Test Coverage Analysis: MatchFlow.test.js

User Flow:
1. Click "Continue" button
2. See "Press Kick Off to Start" screen
3. Click "Kick Off" button
4. Simulation runs

Test Coverage:
✅ Step 1: Click Continue (line 45)
✅ Step 2: Screen renders (line 48)
✅ Step 3: Kick Off button present (line 52)
❌ Step 4: Simulation NOT tested!

🔴 GAP DETECTED:
Test doesn't verify /api/simulate-match is called
Missing assertion:
  expect(fetch).toHaveBeenCalledWith('/api/simulate-match', ...)

Suggested fix:
Add mock for fetch and assert it's called ONLY after Kick Off
```

---

### Tool 6: `@css detect React double mount issues`

**Purpose:** Identify StrictMode double-mount side effects

**Usage:**
```
@css detect double mount in MatchSimulation
```

**What It Does:**
1. Checks for React.StrictMode
2. Analyzes useEffect dependencies
3. Detects duplicate API calls
4. Suggests idempotency guards

**Output:**
```
🔍 React StrictMode Analysis

Environment: Development mode
StrictMode: ENABLED ✅

Component: MatchSimulation
useEffect found (line 25):
  useEffect(() => {
    simulateMatch(); ← ⚠️  Side effect on mount
  }, []); ← Empty deps = runs on mount

🔴 DOUBLE MOUNT ISSUE:
1. First mount: simulateMatch() called
2. Unmount (StrictMode)
3. Second mount: simulateMatch() called again
Result: TWO API calls, duplicate data mutations

Recommended fix:
Option 1: Remove auto-simulation (best)
Option 2: Add guard:
  const hasSimulated = useRef(false);
  useEffect(() => {
    if (hasSimulated.current) return;
    hasSimulated.current = true;
    simulateMatch();
  }, []);
```

---

### Tool 7: `@css log insertion points`

**Purpose:** Auto-add logging at critical decision points for runtime visibility

**Usage:**
```
@css add logs to track simulation trigger
```

**What It Does:**
1. Identifies key functions (event handlers, API calls, mutations)
2. Inserts structured logging
3. Includes context (user action, state snapshot, timestamp)
4. Creates log query helpers

**Output:**
```
📝 Logging added to:

1. MatchSimulation.tsx:handleKickOff (line 35)
   + console.log('[DEBUG] Kick Off initiated', { 
       fixtureId, 
       timestamp: Date.now(),
       userAction: 'Kick Off button' 
     });

2. MatchSimulation.tsx:simulateMatch (line 45)
   + console.log('[DEBUG] Simulation starting', { 
       fixtureId, 
       played: fixture.played,
       caller: 'handleKickOff' 
     });

3. simulateMatch API endpoint (backend)
   + logger.info('Match simulation requested', {
       fixtureId,
       endpoint: '/api/simulate-match',
       method: 'POST'
     });

4. fixtures.json mutation
   + logger.info('Fixture updated', {
       fixtureId,
       played: true,
       score: { home: 2, away: 1 }
     });

Query logs:
  @css show logs for fixtureId=1 between 10:30:00 and 10:31:00
```

---

## Complete Example: Fixing "Match Already Played" Bug

### Step 1: User Reports Issue
```
@css The first match says "already played" when I click Continue on a fresh game
```

### Step 2: Agent Uses Tools (Not Guessing!)

**Agent:**
```
Let me trace the actual flow instead of guessing...

Running: @css trace flow from Continue to match screen

📍 Flow Trace:
1. Continue clicked → navigate('/match')
2. MatchSimulation mounts
3. useEffect triggers simulateMatch() ← AUTO-FIRES!
4. API POST /api/simulate-match
5. fixtures[0].played = true

🔴 FOUND IT: Simulation auto-triggers on mount!
```

### Step 3: Validate Issue with Assertion

**Agent:**
```
Let me verify this is wrong...

Running: @css assert no API calls before "Kick Off"

❌ FAILED: API called 0.1s after mount, BEFORE user action

This confirms the bug.
```

### Step 4: Create Proper Test

**Agent:**
```
Creating integration test to verify flow...

// MatchFlow.test.js
test('should NOT simulate until Kick Off clicked', async () => {
  render(<App />);
  
  // Step 1: Continue to match screen
  fireEvent.click(screen.getByText('Continue'));
  await waitFor(() => screen.getByText('Press Kick Off'));
  
  // Step 2: Verify NO simulation yet
  expect(fetch).not.toHaveBeenCalled(); ✅
  
  // Step 3: Click Kick Off
  fireEvent.click(screen.getByText('Kick Off'));
  
  // Step 4: NOW simulation should happen
  await waitFor(() => 
    expect(fetch).toHaveBeenCalledWith('/api/simulate-match')
  );
});
```

### Step 5: Apply Fix

**Agent:**
```
Removing auto-simulation useEffect...
Adding explicit Kick Off button...
Moving simulation to handleKickOff handler...

✅ Changes made to: MatchSimulation.tsx
```

### Step 6: Validate Fix

**Agent:**
```
Running test... ✅ PASS
Running: @css snapshot before/after Kick Off
  Before: played = false ✅
  After: played = true ✅

Running: @css assert no API before Kick Off
  ✅ No calls before user action

All validations passed! Fix confirmed.
```

---

## Usage Instructions

### In Chat:
```
@css use debug helper to trace why [issue]
@css snapshot [file] before [action]
@css assert no mutations before [event]
@css validate test covers [flow]
@css detect side effects in [component]
@css add logging to [function]
```

### The agent will:
1. Use MCP tools to **trace actual behavior**
2. **Snapshot state** before/after actions
3. **Assert no premature effects**
4. **Validate test coverage** matches real flow
5. **Add logging** for runtime visibility
6. **Apply fix** only after confirming root cause
7. **Validate fix** works before claiming success

---

## Key Principles (From RCA)

### ❌ DON'T:
- Guess about data corruption
- Assume initialization issues
- Claim success without runtime validation
- Kill servers unless instructed
- Test isolated components only
- Refactor before understanding root cause

### ✅ DO:
- Trace actual UI event → mutation flow
- Snapshot state before/after critical actions
- Assert no side effects before user action
- Test complete user journey (integration)
- Add logging at decision points
- Validate runtime behavior, not just tests
- Apply fix only after confirming root cause

---

## Summary

**Before (2-hour back-and-forth):**
- Agent guesses → User corrects → Agent guesses again → repeat

**After (1-2 attempts):**
- Agent traces flow → Confirms issue → Tests exact scenario → Applies fix → Validates → Done

**The difference:** MCP tools force **evidence-based debugging** instead of **assumption-based fixing**.
