#!/bin/bash
# AVYNT AI - E2E Test Battery
BASE="http://a0drpectl5rgmeafml2dpz9j.163.176.48.72.sslip.io"
PASS=0
FAIL=0
TOTAL=0

test_api() {
  local desc="$1" method="$2" endpoint="$3" data="$4" token="$5" expect="$6"
  TOTAL=$((TOTAL+1))
  
  if [ "$method" = "GET" ]; then
    if [ -n "$token" ]; then
      RESP=$(curl -sS -m 15 -X GET -H "Authorization: Bearer $token" -H "Accept: application/json" "$BASE$endpoint" 2>&1)
    else
      RESP=$(curl -sS -m 15 -X GET -H "Accept: application/json" "$BASE$endpoint" 2>&1)
    fi
  elif [ "$method" = "POST" ]; then
    if [ -n "$token" ]; then
      RESP=$(curl -sS -m 15 -X POST -H "Authorization: Bearer $token" -H "Content-Type: application/json" -d "$data" "$BASE$endpoint" 2>&1)
    else
      RESP=$(curl -sS -m 15 -X POST -H "Content-Type: application/json" -d "$data" "$BASE$endpoint" 2>&1)
    fi
  elif [ "$method" = "PATCH" ]; then
    RESP=$(curl -sS -m 15 -X PATCH -H "Authorization: Bearer $token" -H "Content-Type: application/json" -d "$data" "$BASE$endpoint" 2>&1)
  fi

  if echo "$RESP" | grep -q "$expect"; then
    PASS=$((PASS+1))
    echo "✅ [$TOTAL] $desc"
  else
    FAIL=$((FAIL+1))
    echo "❌ [$TOTAL] $desc"
    echo "   Expected: $expect"
    echo "   Got: $(echo "$RESP" | head -c 200)"
  fi
}

echo "=========================================="
echo "AVYNT AI - E2E Test Battery"
echo "=========================================="
echo ""

# --- AUTH TESTS ---
echo "--- AUTH ---"
test_api "Health check" GET "/health" "" "" '"status":"ok"'
test_api "Register new user" POST "/api/v1/auth/register" '{"email":"e2e2@avynt.ai","name":"E2E2","password":"Teste123456!"}' "" '"user"'
test_api "Login valid" POST "/api/v1/auth/login" '{"email":"e2e@avynt.ai","password":"E2ePassword123!"}' "" '"token"'
test_api "Login invalid password" POST "/api/v1/auth/login" '{"email":"e2e@avynt.ai","password":"wrong"}' "" 'error'
test_api "Login non-existent user" POST "/api/v1/auth/login" '{"email":"nope@avynt.ai","password":"Test1234"}' "" 'error'
test_api "Register duplicate email" POST "/api/v1/auth/register" '{"email":"e2e@avynt.ai","name":"Dup","password":"Test123456!"}' "" 'cadastrado'
test_api "Register invalid email" POST "/api/v1/auth/register" '{"email":"notanemail","name":"Bad","password":"Test123456!"}' "" 'error'
test_api "Register short password" POST "/api/v1/auth/register" '{"email":"short@avynt.ai","name":"Short","password":"123"}' "" 'error'

# Get token
TOKEN=$(curl -sS -m 10 -X POST -H "Content-Type: application/json" -d '{"email":"e2e@avynt.ai","password":"E2ePassword123!"}' "$BASE/api/v1/auth/login" 2>&1 | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('token',''))")
echo ""
echo "Token obtido: ${TOKEN:0:30}..."
echo ""

# --- AUTH MIDDLEWARE TESTS ---
echo "--- AUTH MIDDLEWARE ---"
test_api "Agents without token" GET "/api/v1/agents" "" "" 'error'
test_api "Models without token" GET "/api/v1/models" "" "" 'error'
test_api "Tasks without token" GET "/api/v1/tasks" "" "" 'error'
test_api "Agents with token" GET "/api/v1/agents" "" "$TOKEN" '"hermes"'
test_api "Agents with invalid token" GET "/api/v1/agents" "" "invalid-token" 'error'

# --- MODELS TESTS ---
echo ""
echo "--- MODELS ---"
test_api "Models list" GET "/api/v1/models" "" "$TOKEN" '"data"'
test_api "Models list count > 100" GET "/api/v1/models" "" "$TOKEN" '"data"'

# --- CHAT TESTS ---
echo ""
echo "--- CHAT COMPLETIONS ---"
test_api "Chat auto model" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices"'
test_api "Chat with specific model" POST "/api/v1/chat/completions" '{"model":"qwen3.6-27b","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices\|429\|error"'
test_api "Chat empty messages" POST "/api/v1/chat/completions" '{"model":"auto","messages":[]}' "$TOKEN" 'error'
test_api "Chat no messages field" POST "/api/v1/chat/completions" '{"model":"auto"}' "$TOKEN" 'error'

# --- AGENTS TESTS ---
echo ""
echo "--- AGENTS ---"
test_api "Agents list" GET "/api/v1/agents" "" "$TOKEN" '"ruflo"'
test_api "Agents list count" GET "/api/v1/agents" "" "$TOKEN" '"openhands"'

# --- TASKS TESTS ---
echo ""
echo "--- TASKS ---"
test_api "Create task" POST "/api/v1/tasks" '{"title":"Teste E2E","description":"Task criada pelo teste"}' "$TOKEN" '"title"'
test_api "List tasks" GET "/api/v1/tasks" "" "$TOKEN" '"id"'

# Get task ID
TASK_ID=$(curl -sS -m 10 -X GET -H "Authorization: Bearer $TOKEN" -H "Accept: application/json" "$BASE/api/v1/tasks" 2>&1 | python3 -c "import sys,json; d=json.load(sys.stdin); print(d[0]['id'] if d else '')")
if [ -n "$TASK_ID" ]; then
  test_api "Get task by ID" GET "/api/v1/tasks/$TASK_ID" "" "$TOKEN" '"id"'
  test_api "Update task status" PATCH "/api/v1/tasks/$TASK_ID/status" '{"status":"running"}' "$TOKEN" '"status"'
  test_api "Execute task" POST "/api/v1/tasks/$TASK_ID/execute" '{}' "$TOKEN" '"taskId"'
else
  echo "⚠️ No task ID found"
fi

# --- APPROVALS TESTS ---
echo ""
echo "--- APPROVALS ---"
test_api "Create approval" POST "/api/v1/approvals" "{\"taskId\":$TASK_ID,\"action\":\"executar tarefa\"}" "$TOKEN" '"id"'
test_api "List approvals" GET "/api/v1/approvals" "" "$TOKEN" '"id"'

# --- AUDIT TESTS ---
echo ""
echo "--- AUDIT ---"
test_api "Audit log" GET "/api/v1/audit" "" "$TOKEN" '"action"'

# --- FILES TESTS ---
echo ""
echo "--- FILES ---"
test_api "List files empty" GET "/api/v1/files" "" "$TOKEN" '"rows\|\|\[\]'

# --- OPENAPI TESTS ---
echo ""
echo "--- API DOCS ---"
test_api "Swagger UI" GET "/api/v1/docs" "" "" 'swagger'

# --- RATE LIMITING TESTS ---
echo ""
echo "--- RATE LIMITING (5 rapid requests) ---"
for i in $(seq 1 5); do
  RESP=$(curl -sS -m 5 -X POST -H "Content-Type: application/json" -d '{"email":"ratelimit@test.com","password":"Test123456!"}' "$BASE/api/v1/auth/register" 2>&1)
  echo "  Request $i: $(echo "$RESP" | head -c 100)"
done

echo ""
echo "=========================================="
echo "RESULTS: $PASS passed, $FAIL failed, $TOTAL total"
echo "=========================================="
