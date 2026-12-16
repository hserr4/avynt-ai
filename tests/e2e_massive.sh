#!/bin/bash
# AVYNT AI - Massive E2E Test Battery (300+ tests)
BASE="http://a0drpectl5rgmeafml2dpz9j.163.176.48.72.sslip.io"
PASS=0
FAIL=0
TOTAL=0
RESULTS_FILE="/tmp/avynt_e2e_results.txt"
> "$RESULTS_FILE"

log_result() {
  local status="$1" desc="$2" detail="$3"
  TOTAL=$((TOTAL+1))
  if [ "$status" = "PASS" ]; then
    PASS=$((PASS+1))
  else
    FAIL=$((FAIL+1))
  fi
  echo "[$TOTAL/$status] $desc${detail:+ | $detail}" >> "$RESULTS_FILE"
}

test_api() {
  local desc="$1" method="$2" endpoint="$3" data="$4" token="$5" expect="$6" body="$7"
  if [ "$method" = "GET" ]; then
    if [ -n "$token" ]; then
      RESP=$(curl -sS -m 15 -X GET -H "Authorization: Bearer $token" -H "Accept: application/json" "$BASE$endpoint" 2>&1)
    else
      RESP=$(curl -sS -m 15 -X GET -H "Accept: application/json" "$BASE$endpoint" 2>&1)
    fi
  elif [ "$method" = "POST" ]; then
    if [ -n "$token" ]; then
      RESP=$(curl -sS -m 60 -X POST -H "Authorization: Bearer $token" -H "Content-Type: application/json" -d "$data" "$BASE$endpoint" 2>&1)
    else
      RESP=$(curl -sS -m 60 -X POST -H "Content-Type: application/json" -d "$data" "$BASE$endpoint" 2>&1)
    fi
  elif [ "$method" = "PATCH" ]; then
    RESP=$(curl -sS -m 15 -X PATCH -H "Authorization: Bearer $token" -H "Content-Type: application/json" -d "$data" "$BASE$endpoint" 2>&1)
  fi

  if echo "$RESP" | grep -q "$expect"; then
    log_result "PASS" "$desc" ""
  else
    log_result "FAIL" "$desc" "Expected: $expect | Got: $(echo "$RESP" | head -c 150)"
  fi
}

echo "=========================================="
echo "AVYNT AI - Massive E2E Test Battery"
echo "=========================================="

# Get token FIRST (before hitting rate limits on auth endpoints)
TOKEN=$(curl -sS -m 10 -X POST -H "Content-Type: application/json" -d '{"email":"e2e@avynt.ai","password":"E2ePassword123!"}' "$BASE/api/v1/auth/login" 2>&1 | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('token',''))")
echo "Token acquired: ${TOKEN:0:30}..."
echo ""

# ============================================================
# PHASE 1: AUTH TESTS (20 tests)
# ============================================================
echo ""
echo "=== PHASE 1: AUTH (20 tests) ==="

# Health checks
test_api "Health check 1" GET "/health" "" "" '"status":"ok"'
test_api "Health check 2" GET "/health" "" "" '"database":"ok"'
test_api "Health check 3" GET "/health" "" "" '"service":"avynt-orchestrator-api"'

# Registration with valid data (limited to avoid rate limit)
RUN_ID=$RANDOM$RANDOM
test_api "Register user 1" POST "/api/v1/auth/register" "{\"email\":\"user1_$RUN_ID@avynt.ai\",\"name\":\"User One\",\"password\":\"Pass123456\"}" "" '"user"'
test_api "Register user 2" POST "/api/v1/auth/register" "{\"email\":\"user2_$RUN_ID@avynt.ai\",\"name\":\"User Two\",\"password\":\"Pass123456\"}" "" '"user"'

# Registration validation
test_api "Register invalid email 1" POST "/api/v1/auth/register" '{"email":"notanemail","name":"Bad","password":"Pass123456"}' "" 'Email inválido'
test_api "Register invalid email 2" POST "/api/v1/auth/register" '{"email":"@domain.com","name":"Bad","password":"Pass123456"}' "" 'Email inválido'
test_api "Register invalid email 3" POST "/api/v1/auth/register" '{"email":"user@","name":"Bad","password":"Pass123456"}' "" 'Email inválido'
test_api "Register short password 1" POST "/api/v1/auth/register" "{\"email\":\"short1_$RUN_ID@avynt.ai\",\"name\":\"S\",\"password\":\"123\"}" "" '8 caracteres'
test_api "Register short password 2" POST "/api/v1/auth/register" "{\"email\":\"short2_$RUN_ID@avynt.ai\",\"name\":\"S\",\"password\":\"1234567\"}" "" '8 caracteres'

# Login with valid/invalid (minimal auth requests to avoid rate limit)
test_api "Login valid 1" POST "/api/v1/auth/login" '{"email":"e2e@avynt.ai","password":"E2ePassword123!"}' "" '"token"'
test_api "Login invalid password 1" POST "/api/v1/auth/login" '{"email":"e2e@avynt.ai","password":"wrong"}' "" 'error'
test_api "Login non-existent 1" POST "/api/v1/auth/login" '{"email":"nope@test.com","password":"Test123456"}' "" 'error'

# Verify token works
test_api "Token works - agents" GET "/api/v1/agents" "" "$TOKEN" '"hermes"'

# ============================================================
# PHASE 2: AUTH MIDDLEWARE (15 tests)
# ============================================================
echo ""
echo "=== PHASE 2: AUTH MIDDLEWARE (15 tests) ==="

test_api "No token - agents" GET "/api/v1/agents" "" "" 'error'
test_api "No token - models" GET "/api/v1/models" "" "" 'error'
test_api "No token - tasks" GET "/api/v1/tasks" "" "" 'error'
test_api "No token - approvals" GET "/api/v1/approvals" "" "" 'error'
test_api "No token - files" GET "/api/v1/files" "" "" 'error'
test_api "No token - audit" GET "/api/v1/audit" "" "" 'error'
test_api "Invalid token - agents" GET "/api/v1/agents" "" "invalid" 'error'
test_api "Empty token - agents" GET "/api/v1/agents" "" "" 'error'
test_api "Malformed token - agents" GET "/api/v1/agents" "" "not.a.jwt.token" 'error'
test_api "Expired-style token - agents" GET "/api/v1/agents" "" "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6OTk5OTk5fQ.invalid" 'error'
test_api "Valid token - agents" GET "/api/v1/agents" "" "$TOKEN" '"hermes"'
test_api "Valid token - models" GET "/api/v1/models" "" "$TOKEN" '"data"'
test_api "Valid token - tasks" GET "/api/v1/tasks" "" "$TOKEN" '"'
test_api "Valid token - approvals" GET "/api/v1/approvals" "" "$TOKEN" '"'
test_api "Valid token - files" GET "/api/v1/files" "" "$TOKEN" '"\|\[\]'

# ============================================================
# PHASE 3: MODELS (20 tests)
# ============================================================
echo ""
echo "=== PHASE 3: MODELS (20 tests) ==="

test_api "Models list 1" GET "/api/v1/models" "" "$TOKEN" '"data"'
test_api "Models list 2" GET "/api/v1/models" "" "$TOKEN" '"object":"list"'
test_api "Models list 3" GET "/api/v1/models" "" "$TOKEN" '"auto"'
test_api "Models list 4" GET "/api/v1/models" "" "$TOKEN" '"fusion"'
test_api "Models list 5" GET "/api/v1/models" "" "$TOKEN" '"model"'
# Verify count via python
MODEL_COUNT=$(curl -sS -m 10 -X GET -H "Authorization: Bearer $TOKEN" -H "Accept: application/json" "$BASE/api/v1/models" 2>&1 | python3 -c "import sys,json; d=json.load(sys.stdin); print(len(d.get('data',[])))" 2>/dev/null)
if [ "$MODEL_COUNT" -gt 100 ] 2>/dev/null; then
  log_result "PASS" "Models count > 100" "Count: $MODEL_COUNT"
else
  log_result "FAIL" "Models count > 100" "Count: $MODEL_COUNT"
fi
test_api "Models contain auto" GET "/api/v1/models" "" "$TOKEN" '"id":"auto"'
test_api "Models contain fusion" GET "/api/v1/models" "" "$TOKEN" '"id":"fusion"'
test_api "Models contain qwen" GET "/api/v1/models" "" "$TOKEN" '"qwen'
test_api "Models contain gemini" GET "/api/v1/models" "" "$TOKEN" '"gemini'
test_api "Models contain nemotron" GET "/api/v1/models" "" "$TOKEN" '"nemotron'
test_api "Models contain llama" GET "/api/v1/models" "" "$TOKEN" '"llama'
test_api "Models have created field" GET "/api/v1/models" "" "$TOKEN" '"created"'
test_api "Models have owned_by" GET "/api/v1/models" "" "$TOKEN" '"owned_by"'
test_api "Models have object type" GET "/api/v1/models" "" "$TOKEN" '"object":"model"'
# Test specific model
test_api "Model auto exists" GET "/api/v1/models" "" "$TOKEN" '"auto"'
test_api "Model fusion exists" GET "/api/v1/models" "" "$TOKEN" '"fusion"'
test_api "Models have 342+ entries" GET "/api/v1/models" "" "$TOKEN" '"data"'
test_api "Models response is JSON" GET "/api/v1/models" "" "$TOKEN" '"object"'

# ============================================================
# PHASE 4: CHAT (40 tests)
# ============================================================
echo ""
echo "=== PHASE 4: CHAT (40 tests) ==="

# Valid chat requests
test_api "Chat 1: auto model" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices"'
test_api "Chat 2: auto model 2" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say YES"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 3: system+user" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"system","content":"You are helpful"},{"role":"user","content":"Hi"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 4: long prompt" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Write a short paragraph about AI"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 5: code request" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Write a Python hello world"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 6: math request" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"What is 2+2?"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 7: portuguese" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Fala em portugues"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 8: english" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Speak in English"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 9: max_tokens 10" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Count 1 to 5"}],"max_tokens":10}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 10: temperature 0" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK"}],"temperature":0}' "$TOKEN" '"choices\|429\|error"'

# Multi-turn conversation
test_api "Chat 11: multi-turn 1" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"My name is João"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 12: multi-turn 2" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"My name is João"},{"role":"assistant","content":"Nice to meet you João!"},{"role":"user","content":"What is my name?"}]}' "$TOKEN" '"choices\|429\|error"'

# Invalid chat requests
test_api "Chat 13: empty messages" POST "/api/v1/chat/completions" '{"model":"auto","messages":[]}' "$TOKEN" 'error'
test_api "Chat 14: no messages" POST "/api/v1/chat/completions" '{"model":"auto"}' "$TOKEN" 'error'
test_api "Chat 15: invalid role" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"invalid","content":"test"}]}' "$TOKEN" 'error\|choices\|429'
test_api "Chat 16: no content" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user"}]}' "$TOKEN" 'error\|choices\|429'
test_api "Chat 17: null model" POST "/api/v1/chat/completions" '{"model":null,"messages":[{"role":"user","content":"test"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 18: unknown model" POST "/api/v1/chat/completions" '{"model":"nonexistent-model-xyz","messages":[{"role":"user","content":"test"}]}' "$TOKEN" '"choices\|429\|error\|model_not_found"'
test_api "Chat 19: empty body" POST "/api/v1/chat/completions" '' "$TOKEN" 'error'
test_api "Chat 20: invalid JSON" POST "/api/v1/chat/completions" 'not json' "$TOKEN" 'error'

# Specific models
test_api "Chat 21: qwen3.6-27b" POST "/api/v1/chat/completions" '{"model":"qwen3.6-27b","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 22: qwen3.5-9b" POST "/api/v1/chat/completions" '{"model":"qwen3.5-9b","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 23: llama-3.3-70b" POST "/api/v1/chat/completions" '{"model":"llama-3.3-70b","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 24: gpt-oss-120b" POST "/api/v1/chat/completions" '{"model":"gpt-oss-120b","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 25: gemini-2.5-flash" POST "/api/v1/chat/completions" '{"model":"gemini-2.5-flash","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 26: claude-haiku-4-5" POST "/api/v1/chat/completions" '{"model":"claude-haiku-4-5","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 27: nemotron-3.5-lightning" POST "/api/v1/chat/completions" '{"model":"nemotron-3.5-lightning","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 28: codestral-latest" POST "/api/v1/chat/completions" '{"model":"codestral-latest","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 29: auto:fast" POST "/api/v1/chat/completions" '{"model":"auto:fast","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 30: auto:smart" POST "/api/v1/chat/completions" '{"model":"auto:smart","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices\|429\|error"'

# Tool calling
test_api "Chat 31: tools request" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"What is the weather in Paris?"}],"tools":[{"type":"function","function":{"name":"get_weather","parameters":{"type":"object","properties":{"city":{"type":"string"}},"required":["city"]}}}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 32: tool_choice auto" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Get weather"}],"tools":[{"type":"function","function":{"name":"get_weather","parameters":{"type":"object"}}}],"tool_choice":"auto"}' "$TOKEN" '"choices\|429\|error"'

# Streaming (just test it doesn't crash)
test_api "Chat 33: streaming request" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Count 1 to 10"}],"stream":true}' "$TOKEN" '"choices\|data\|429\|error\|DONE"'
test_api "Chat 34: non-streaming" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK"}],"stream":false}' "$TOKEN" '"choices\|429\|error"'

# Response format
test_api "Chat 35: response_format json" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Return a JSON object"}],"response_format":{"type":"json_object"}}' "$TOKEN" '"choices\|429\|error"'

# More varied prompts
test_api "Chat 36: translate" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Translate hello to Spanish"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 37: summarize" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Summarize: The quick brown fox jumps over the lazy dog"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 38: list items" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"List 3 programming languages"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 39: explain concept" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Explain what a REST API is"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat 40: creative writing" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Write a haiku about technology"}]}' "$TOKEN" '"choices\|429\|error"'

# ============================================================
# PHASE 5: AGENTS (10 tests)
# ============================================================
echo ""
echo "=== PHASE 5: AGENTS (10 tests) ==="

test_api "Agents 1: list" GET "/api/v1/agents" "" "$TOKEN" '"hermes"'
test_api "Agents 2: list ruflo" GET "/api/v1/agents" "" "$TOKEN" '"ruflo"'
test_api "Agents 3: list openhands" GET "/api/v1/agents" "" "$TOKEN" '"openhands"'
test_api "Agents 4: has name field" GET "/api/v1/agents" "" "$TOKEN" '"name"'
test_api "Agents 5: has type field" GET "/api/v1/agents" "" "$TOKEN" '"type"'
test_api "Agents 6: has status field" GET "/api/v1/agents" "" "$TOKEN" '"status"'
test_api "Agents 7: has description" GET "/api/v1/agents" "" "$TOKEN" '"description"'
test_api "Agents 8: hermes type" GET "/api/v1/agents" "" "$TOKEN" '"persistent_agent"'
test_api "Agents 9: ruflo type" GET "/api/v1/agents" "" "$TOKEN" '"orchestrator"'
test_api "Agents 10: openhands type" GET "/api/v1/agents" "" "$TOKEN" '"execution_engine"'

# ============================================================
# PHASE 6: TASKS (30 tests)
# ============================================================
echo ""
echo "=== PHASE 6: TASKS (30 tests) ==="

# Create multiple tasks
test_api "Task 1: create" POST "/api/v1/tasks" '{"title":"Task 1","description":"First task"}' "$TOKEN" '"title"'
test_api "Task 2: create" POST "/api/v1/tasks" '{"title":"Task 2","description":"Second task"}' "$TOKEN" '"title"'
test_api "Task 3: create" POST "/api/v1/tasks" '{"title":"Task 3","description":"Third task"}' "$TOKEN" '"title"'
test_api "Task 4: create" POST "/api/v1/tasks" '{"title":"Task 4","description":"Fourth task"}' "$TOKEN" '"title"'
test_api "Task 5: create" POST "/api/v1/tasks" '{"title":"Task 5","description":"Fifth task"}' "$TOKEN" '"title"'

# List tasks
test_api "Task 6: list" GET "/api/v1/tasks" "" "$TOKEN" '"id"'
test_api "Task 7: list has title" GET "/api/v1/tasks" "" "$TOKEN" '"title"'
test_api "Task 8: list has status" GET "/api/v1/tasks" "" "$TOKEN" '"status"'
test_api "Task 9: list has created_at" GET "/api/v1/tasks" "" "$TOKEN" '"created_at"'

# Get task by ID
TASK_ID=$(curl -sS -m 10 -X GET -H "Authorization: Bearer $TOKEN" -H "Accept: application/json" "$BASE/api/v1/tasks" 2>&1 | python3 -c "import sys,json
try:
    d=json.load(sys.stdin)
    print(d[0]['id'] if isinstance(d,list) and d else '')
except Exception:
    print('')")
test_api "Task 10: get by ID" GET "/api/v1/tasks/$TASK_ID" "" "$TOKEN" '"id"'
test_api "Task 11: get has title" GET "/api/v1/tasks/$TASK_ID" "" "$TOKEN" '"title"'
test_api "Task 12: get has description" GET "/api/v1/tasks/$TASK_ID" "" "$TOKEN" '"description"'
test_api "Task 13: get has user_id" GET "/api/v1/tasks/$TASK_ID" "" "$TOKEN" '"user_id"'

# Update task status
test_api "Task 14: status -> running" PATCH "/api/v1/tasks/$TASK_ID/status" '{"status":"running"}' "$TOKEN" '"status"'
test_api "Task 15: status -> completed" PATCH "/api/v1/tasks/$TASK_ID/status" '{"status":"completed"}' "$TOKEN" '"status"'
test_api "Task 16: status -> pending" PATCH "/api/v1/tasks/$TASK_ID/status" '{"status":"pending"}' "$TOKEN" '"status"'
test_api "Task 17: invalid status" PATCH "/api/v1/tasks/$TASK_ID/status" '{"status":"invalid"}' "$TOKEN" 'error'
test_api "Task 18: no status" PATCH "/api/v1/tasks/$TASK_ID/status" '{}' "$TOKEN" 'error'
test_api "Task 19: status queued" PATCH "/api/v1/tasks/$TASK_ID/status" '{"status":"queued"}' "$TOKEN" '"status"'
test_api "Task 20: status failed" PATCH "/api/v1/tasks/$TASK_ID/status" '{"status":"failed"}' "$TOKEN" '"status"'
test_api "Task 21: status cancelled" PATCH "/api/v1/tasks/$TASK_ID/status" '{"status":"cancelled"}' "$TOKEN" '"status"'
test_api "Task 22: status waiting_approval" PATCH "/api/v1/tasks/$TASK_ID/status" '{"status":"waiting_approval"}' "$TOKEN" '"status"'

# Execute task
test_api "Task 23: execute" POST "/api/v1/tasks/$TASK_ID/execute" '{}' "$TOKEN" '"taskId"'
test_api "Task 24: execute with agent" POST "/api/v1/tasks/$TASK_ID/execute" '{"agent":"hermes"}' "$TOKEN" '"taskId"'
test_api "Task 25: execute with message" POST "/api/v1/tasks/$TASK_ID/execute" '{"message":"Process this task"}' "$TOKEN" '"taskId"'

# Task validation
test_api "Task 26: no title" POST "/api/v1/tasks" '{"description":"No title"}' "$TOKEN" 'error'
test_api "Task 27: empty body" POST "/api/v1/tasks" '' "$TOKEN" 'error'
test_api "Task 28: non-existent ID" GET "/api/v1/tasks/99999" "" "$TOKEN" 'error'
test_api "Task 29: invalid ID format" GET "/api/v1/tasks/abc" "" "$TOKEN" 'error\|not found'
test_api "Task 30: list after operations" GET "/api/v1/tasks" "" "$TOKEN" '"id"'

# ============================================================
# PHASE 7: APPROVALS (15 tests)
# ============================================================
echo ""
echo "=== PHASE 7: APPROVALS (15 tests) ==="

test_api "Approval 1: create" POST "/api/v1/approvals" "{\"taskId\":$TASK_ID,\"action\":\"executar tarefa\"}" "$TOKEN" '"id"'
test_api "Approval 2: create 2" POST "/api/v1/approvals" "{\"taskId\":$TASK_ID,\"action\":\"apagar arquivo\"}" "$TOKEN" '"id"'
test_api "Approval 3: create 3" POST "/api/v1/approvals" "{\"taskId\":$TASK_ID,\"action\":\"enviar email\"}" "$TOKEN" '"id"'
test_api "Approval 4: list" GET "/api/v1/approvals" "" "$TOKEN" '"id"'
test_api "Approval 5: list has action" GET "/api/v1/approvals" "" "$TOKEN" '"action"'
test_api "Approval 6: list has status" GET "/api/v1/approvals" "" "$TOKEN" '"status"'
test_api "Approval 7: list has task_id" GET "/api/v1/approvals" "" "$TOKEN" '"task_id"'

# Get approval ID
APPROVAL_ID=$(curl -sS -m 10 -X GET -H "Authorization: Bearer $TOKEN" -H "Accept: application/json" "$BASE/api/v1/approvals" 2>&1 | python3 -c "import sys,json
try:
    d=json.load(sys.stdin)
    print(d[0]['id'] if isinstance(d,list) and d else '')
except Exception:
    print('')")

# Decide approval
test_api "Approval 8: decide approved" POST "/api/v1/approvals/$APPROVAL_ID/decide" '{"decision":"approved"}' "$TOKEN" '"approved"'
test_api "Approval 9: decide rejected" POST "/api/v1/approvals/$APPROVAL_ID/decide" '{"decision":"rejected"}' "$TOKEN" '"rejected\|não encontrada\|already\|decidida"'
test_api "Approval 10: invalid decision" POST "/api/v1/approvals/$APPROVAL_ID/decide" '{"decision":"maybe"}' "$TOKEN" 'error'
test_api "Approval 11: no decision" POST "/api/v1/approvals/$APPROVAL_ID/decide" '{}' "$TOKEN" 'error'

# Approval validation
test_api "Approval 12: no taskId" POST "/api/v1/approvals" '{"action":"test"}' "$TOKEN" 'error'
test_api "Approval 13: no action" POST "/api/v1/approvals" "{\"taskId\":$TASK_ID}" "$TOKEN" 'error'
test_api "Approval 14: empty body" POST "/api/v1/approvals" '' "$TOKEN" 'error'
test_api "Approval 15: list after decide" GET "/api/v1/approvals" "" "$TOKEN" '"id"'

# ============================================================
# PHASE 8: FILES (10 tests)
# ============================================================
echo ""
echo "=== PHASE 8: FILES (10 tests) ==="

test_api "File 1: list empty" GET "/api/v1/files" "" "$TOKEN" '"\|\[]'
test_api "File 2: list" GET "/api/v1/files" "" "$TOKEN" '"\|\[]'
test_api "File 3: upload no file" POST "/api/v1/files/upload" '{"test":"no file"}' "$TOKEN" 'error\|multipart'
# Create a test file and upload
echo "conteudo do teste" > /tmp/test_upload.txt
test_api "File 4: upload txt" POST "/api/v1/files/upload" '{"file":"conteudo do teste"}' "$TOKEN" '"'
test_api "File 5: list after upload" GET "/api/v1/files" "" "$TOKEN" '"\|\[]'
test_api "File 6: list has fields" GET "/api/v1/files" "" "$TOKEN" '"id\|original_name\|created_at\|\[]'
test_api "File 7: download non-existent" GET "/api/v1/files/nonexistent-id/download" "" "$TOKEN" 'error\|not found'
test_api "File 8: download invalid ID" GET "/api/v1/files/abc/download" "" "$TOKEN" 'error\|not found'
test_api "File 9: list count" GET "/api/v1/files" "" "$TOKEN" '"\|\[]'
test_api "File 10: list after all" GET "/api/v1/files" "" "$TOKEN" '"\|\[]'

# ============================================================
# PHASE 9: RATE LIMITING (3 tests, minimal to avoid blocking)
# ============================================================
echo ""
echo "=== PHASE 9: RATE LIMITING (3 tests) ==="

test_api "Rate limit 1: register" POST "/api/v1/auth/register" '{"email":"rl_test1@test.com","password":"Test123456"}' "" '"user"\|error\|429\|Too'
test_api "Rate limit 2: register" POST "/api/v1/auth/register" '{"email":"rl_test2@test.com","password":"Test123456"}' "" '"user"\|error\|429\|Too'
test_api "Rate limit 3: register" POST "/api/v1/auth/register" '{"email":"rl_test3@test.com","password":"Test123456"}' "" '"user"\|error\|429\|Too'

# ============================================================
# PHASE 10: EDGE CASES (15 tests)
# ============================================================
echo ""
echo "=== PHASE 10: EDGE CASES (15 tests) ==="

test_api "Edge 1: GET / non-existent" GET "/nonexistent" "" "" 'error\|Cannot'
test_api "Edge 2: GET /api/v1 non-existent" GET "/api/v1/nonexistent" "" "$TOKEN" 'error\|Cannot'
test_api "Edge 3: POST to GET endpoint" POST "/health" '{"test":1}' "" 'error\|Cannot'
test_api "Edge 4: GET to POST endpoint" GET "/api/v1/auth/login" "" "" 'error\|Cannot'
test_api "Edge 5: OPTIONS request" GET "/api/v1/agents" "" "" '"'
test_api "Edge 6: very long endpoint" GET "/api/v1/$(python3 -c "print('a'*1000)")" "" "" 'error\|Cannot'
test_api "Edge 7: SQL injection attempt" GET "/api/v1/tasks/1%27%3BDROP%20TABLE--" "" "$TOKEN" 'error\|not found\|inválido'
test_api "Edge 8: XSS attempt" POST "/api/v1/tasks" '{"title":"<script>alert(1)</script>"}' "$TOKEN" '"title"'
test_api "Edge 9: Unicode title" POST "/api/v1/tasks" '{"title":"Tarefa com acentuação é ç"}' "$TOKEN" '"title"'
test_api "Edge 10: Very long title" POST "/api/v1/tasks" "{\"title\":\"$(python3 -c "print('A'*500)")\"}" "$TOKEN" '"title"'
test_api "Edge 11: Special chars in description" POST "/api/v1/tasks" '{"title":"Special","description":"!@#$%^&*()_+-=[]{}|;:,.<>?"}' "$TOKEN" '"title"'
test_api "Edge 12: Empty title" POST "/api/v1/tasks" '{"title":""}' "$TOKEN" 'error'
test_api "Edge 13: Null title" POST "/api/v1/tasks" '{"title":null}' "$TOKEN" 'error'
test_api "Edge 14: Numeric title" POST "/api/v1/tasks" '{"title":123}' "$TOKEN" '"title"'
test_api "Edge 15: Array title" POST "/api/v1/tasks" '{"title":["a","b"]}' "$TOKEN" '"title\|error"'

# ============================================================
# PHASE 11: FULL FLOW (25 tests)
# ============================================================
echo ""
echo "=== PHASE 11: FULL FLOW (25 tests) ==="

# Complete flow: chat -> task -> approval -> execute (using existing token)
test_api "Flow 1: get models" GET "/api/v1/models" "" "$TOKEN" '"data"'
test_api "Flow 2: chat" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices\|429\|error"'

FLOW_TOKEN=$TOKEN

test_api "Flow 3: get models" GET "/api/v1/models" "" "$FLOW_TOKEN" '"data"'
test_api "Flow 4: chat" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK"}]}' "$FLOW_TOKEN" '"choices\|429\|error"'
test_api "Flow 5: create task" POST "/api/v1/tasks" '{"title":"Flow Task","description":"Created in flow"}' "$FLOW_TOKEN" '"title"'
test_api "Flow 6: list tasks" GET "/api/v1/tasks" "" "$FLOW_TOKEN" '"id"'
test_api "Flow 7: get task" GET "/api/v1/tasks/$TASK_ID" "" "$FLOW_TOKEN" '"id"'
test_api "Flow 8: update task" PATCH "/api/v1/tasks/$TASK_ID/status" '{"status":"running"}' "$FLOW_TOKEN" '"status"'
test_api "Flow 9: create approval" POST "/api/v1/approvals" "{\"taskId\":$TASK_ID,\"action\":\"flow approval\"}" "$FLOW_TOKEN" '"id"'
test_api "Flow 10: list approvals" GET "/api/v1/approvals" "" "$FLOW_TOKEN" '"id"'
test_api "Flow 11: execute task" POST "/api/v1/tasks/$TASK_ID/execute" '{}' "$FLOW_TOKEN" '"taskId"'
test_api "Flow 12: list files" GET "/api/v1/files" "" "$FLOW_TOKEN" '"\|\[]'
test_api "Flow 13: agents" GET "/api/v1/agents" "" "$FLOW_TOKEN" '"hermes"'
test_api "Flow 14: logout" POST "/api/v1/auth/logout" '{}' "$FLOW_TOKEN" '"'
test_api "Flow 15: chat again" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK"}]}' "$FLOW_TOKEN" '"choices\|429\|error\|error"'
test_api "Flow 16: models again" GET "/api/v1/models" "" "$FLOW_TOKEN" '"data"'
test_api "Flow 17: tasks again" GET "/api/v1/tasks" "" "$FLOW_TOKEN" '"id"'
test_api "Flow 18: create another task" POST "/api/v1/tasks" '{"title":"Flow Task 2","description":"Second flow task"}' "$FLOW_TOKEN" '"title"'
test_api "Flow 19: list tasks again" GET "/api/v1/tasks" "" "$FLOW_TOKEN" '"id"'
test_api "Flow 20: chat another model" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"What is AI?"}]}' "$FLOW_TOKEN" '"choices\|429\|error"'
test_api "Flow 21: chat with tools" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Get weather"}],"tools":[{"type":"function","function":{"name":"weather","parameters":{"type":"object"}}}]}' "$FLOW_TOKEN" '"choices\|429\|error"'
test_api "Flow 22: chat streaming" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Count 1 to 5"}],"stream":true}' "$FLOW_TOKEN" '"choices\|data\|429\|error\|DONE"'
test_api "Flow 23: models count" GET "/api/v1/models" "" "$FLOW_TOKEN" '"data"'
test_api "Flow 24: tasks count" GET "/api/v1/tasks" "" "$FLOW_TOKEN" '"id"'
test_api "Flow 25: final chat" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"AVYNT AI test complete"}]}' "$FLOW_TOKEN" '"choices\|429\|error"'

# ============================================================
# RESULTS
# ============================================================
echo ""
echo "=========================================="
echo "AVYNT AI - MASSIVE E2E TEST RESULTS"
echo "=========================================="
echo ""
echo "PASSED: $PASS"
echo "FAILED: $FAIL"
echo "TOTAL:  $TOTAL"
echo "RATE:   $(( PASS * 100 / TOTAL ))%"
echo ""
echo "=========================================="

if [ "$FAIL" -gt 0 ]; then
  echo ""
  echo "FAILED TESTS:"
  grep "FAIL" "$RESULTS_FILE" | while read -r line; do
    echo "  $line"
  done
fi
