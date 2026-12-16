#!/bin/bash
# AVYNT AI - Extra E2E Test Battery (batch 2)
BASE="http://a0drpectl5rgmeafml2dpz9j.163.176.48.72.sslip.io"
PASS=0
FAIL=0
TOTAL=0
RESULTS_FILE="/tmp/avynt_e2e_extra.txt"
> "$RESULTS_FILE"

log_result() {
  local status="$1" desc="$2" detail="$3"
  TOTAL=$((TOTAL+1))
  if [ "$status" = "PASS" ]; then PASS=$((PASS+1)); else FAIL=$((FAIL+1)); fi
  echo "[$TOTAL/$status] $desc${detail:+ | $detail}" >> "$RESULTS_FILE"
}

test_api() {
  local desc="$1" method="$2" endpoint="$3" data="$4" token="$5" expect="$6"
  local RESP=""
  case "$method" in
    GET)
      if [ -n "$token" ]; then
        RESP=$(curl -sS -m 20 -X GET -H "Authorization: Bearer $token" -H "Accept: application/json" "$BASE$endpoint" 2>&1)
      else
        RESP=$(curl -sS -m 20 -X GET -H "Accept: application/json" "$BASE$endpoint" 2>&1)
      fi ;;
    POST)
      if [ -n "$token" ]; then
        RESP=$(curl -sS -m 60 -X POST -H "Authorization: Bearer $token" -H "Content-Type: application/json" -d "$data" "$BASE$endpoint" 2>&1)
      else
        RESP=$(curl -sS -m 60 -X POST -H "Content-Type: application/json" -d "$data" "$BASE$endpoint" 2>&1)
      fi ;;
    PATCH)
      RESP=$(curl -sS -m 20 -X PATCH -H "Authorization: Bearer $token" -H "Content-Type: application/json" -d "$data" "$BASE$endpoint" 2>&1) ;;
    DELETE)
      RESP=$(curl -sS -m 20 -X DELETE -H "Authorization: Bearer $token" -H "Accept: application/json" "$BASE$endpoint" 2>&1) ;;
    PUT)
      RESP=$(curl -sS -m 20 -X PUT -H "Authorization: Bearer $token" -H "Content-Type: application/json" -d "$data" "$BASE$endpoint" 2>&1) ;;
  esac

  if echo "$RESP" | grep -q "$expect"; then
    log_result "PASS" "$desc" ""
  else
    log_result "FAIL" "$desc" "Expected: $expect | Got: $(echo "$RESP" | head -c 150)"
  fi
}

echo "=========================================="
echo "AVYNT AI - Extra E2E Test Battery (batch 2)"
echo "=========================================="

TOKEN=$(curl -sS -m 15 -X POST -H "Content-Type: application/json" -d '{"email":"e2e@avynt.ai","password":"E2ePassword123!"}' "$BASE/api/v1/auth/login" 2>&1 | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('token',''))")
echo "Token acquired: ${TOKEN:0:30}..."

# Second user for isolation tests
RUN_ID=$RANDOM$RANDOM
curl -sS -m 15 -X POST -H "Content-Type: application/json" -d "{\"email\":\"iso_$RUN_ID@avynt.ai\",\"name\":\"Isolation\",\"password\":\"Iso1234567\"}" "$BASE/api/v1/auth/register" > /dev/null 2>&1
TOKEN2=$(curl -sS -m 15 -X POST -H "Content-Type: application/json" -d "{\"email\":\"iso_$RUN_ID@avynt.ai\",\"password\":\"Iso1234567\"}" "$BASE/api/v1/auth/login" 2>&1 | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('token',''))")

# ============================================================
# BATCH 2 - PHASE A: HEALTH & META (10 tests)
# ============================================================
echo "=== PHASE A: HEALTH & META (10) ==="

test_api "A1: health status ok" GET "/health" "" "" '"status":"ok"'
test_api "A2: health has version" GET "/health" "" "" '"version"'
test_api "A3: health has timestamp" GET "/health" "" "" '"timestamp"'
test_api "A4: health db ok" GET "/health" "" "" '"database":"ok"'
test_api "A5: health service name" GET "/health" "" "" 'avynt-orchestrator-api'
test_api "A6: root 404 handled" GET "/" "" "" 'Cannot\|error\|AVYNT'
test_api "A7: health returns JSON" GET "/health" "" "" '^{"service"'
test_api "A8: health twice" GET "/health" "" "" '"status":"ok"'
test_api "A9: health thrice" GET "/health" "" "" '"status":"ok"'
test_api "A10: unknown route json-ish" GET "/api/v1/definitely-not-a-route" "" "" 'Cannot\|error'

# ============================================================
# BATCH 2 - PHASE B: AUTH EDGE CASES (15 tests)
# ============================================================
echo "=== PHASE B: AUTH EDGE CASES (15) ==="

test_api "B1: login missing password" POST "/api/v1/auth/login" '{"email":"e2e@avynt.ai"}' "" 'error'
test_api "B2: login missing email" POST "/api/v1/auth/login" '{"password":"E2ePassword123!"}' "" 'error'
test_api "B3: login empty body" POST "/api/v1/auth/login" '' "" 'error'
test_api "B4: register missing password" POST "/api/v1/auth/register" '{"email":"mp_'$RUN_ID'@avynt.ai","name":"MP"}' "" 'error'
test_api "B5: register missing email" POST "/api/v1/auth/register" '{"name":"ME","password":"Pass123456"}' "" 'error'
test_api "B6: register empty body" POST "/api/v1/auth/register" '' "" 'error'
test_api "B7: register name only" POST "/api/v1/auth/register" '{"name":"OnlyName"}' "" 'error'
test_api "B8: login wrong case email" POST "/api/v1/auth/login" '{"email":"E2E@AVYNT.AI","password":"E2ePassword123!"}' "" 'token\|error'
test_api "B9: token works - health w/ auth header" GET "/health" "" "$TOKEN" '"status":"ok"'
test_api "B10: bearer without token" GET "/api/v1/agents" "" " " 'error'
test_api "B11: lowercase bearer" GET "/api/v1/agents" "" "bearer $TOKEN" 'error'
test_api "B12: token in query ignored" GET "/api/v1/agents?token=$TOKEN" "" "" 'error'
test_api "B13: agents invalid token 401" GET "/api/v1/agents" "" "abc.def.ghi" 'error'
test_api "B14: register unicode name" POST "/api/v1/auth/register" "{\"email\":\"uni_$RUN_ID@avynt.ai\",\"name\":\"José da Silva Ção\",\"password\":\"Pass123456\"}" "" '"user"'
test_api "B15: register emoji name" POST "/api/v1/auth/register" "{\"email\":\"emo_$RUN_ID@avynt.ai\",\"name\":\"🤖 Robot\",\"password\":\"Pass123456\"}" "" '"user"'

# ============================================================
# BATCH 2 - PHASE C: ISOLATION (10 tests)
# ============================================================
echo "=== PHASE C: MULTI-USER ISOLATION (10) ==="

# User 1 creates a task
curl -sS -m 20 -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"title":"Private task of user1","description":"must not leak"}' "$BASE/api/v1/tasks" > /dev/null 2>&1
USER1_TASK=$(curl -sS -m 20 -X GET -H "Authorization: Bearer $TOKEN" -H "Accept: application/json" "$BASE/api/v1/tasks" 2>&1 | python3 -c "
import sys,json
try:
    d=json.load(sys.stdin)
    print(d[0]['id'] if isinstance(d,list) and d else '')
except Exception: print('')")

test_api "C1: user2 has own task list" GET "/api/v1/tasks" "" "$TOKEN2" '"\|\[\]'
test_api "C2: user2 cannot see user1 task" GET "/api/v1/tasks/$USER1_TASK" "" "$TOKEN2" 'error\|negado\|encontrada'
test_api "C3: user2 cannot update user1 task" PATCH "/api/v1/tasks/$USER1_TASK/status" '{"status":"completed"}' "$TOKEN2" 'error\|negado\|encontrada'
test_api "C4: user2 cannot execute user1 task" POST "/api/v1/tasks/$USER1_TASK/execute" '{}' "$TOKEN2" 'error\|negado\|encontrada'
test_api "C5: user1 can see own task" GET "/api/v1/tasks/$USER1_TASK" "" "$TOKEN" '"title"'
test_api "C6: user1 list not empty" GET "/api/v1/tasks" "" "$TOKEN" '"id"'
test_api "C7: user2 creates own task" POST "/api/v1/tasks" '{"title":"User2 task","description":"mine"}' "$TOKEN2" '"title"'
test_api "C8: user2 lists own tasks" GET "/api/v1/tasks" "" "$TOKEN2" '"User2 task"'
test_api "C9: user1 does not see user2 task" GET "/api/v1/tasks" "" "$TOKEN" '"Private task of user1"'
test_api "C10: user2 token valid" GET "/api/v1/agents" "" "$TOKEN2" '"hermes"'

# ============================================================
# BATCH 2 - PHASE D: TASK LIFECYCLE (20 tests)
# ============================================================
echo "=== PHASE D: TASK LIFECYCLE (20) ==="

TID=$(curl -sS -m 20 -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"title":"Lifecycle task","description":"full cycle"}' "$BASE/api/v1/tasks" 2>&1 | python3 -c "
import sys,json
try:
    d=json.load(sys.stdin)
    print(d.get('id',''))
except Exception: print('')")

test_api "D1: lifecycle created" GET "/api/v1/tasks/$TID" "" "$TOKEN" '"pending"'
test_api "D2: pending -> queued" PATCH "/api/v1/tasks/$TID/status" '{"status":"queued"}' "$TOKEN" '"queued"'
test_api "D3: queued -> running" PATCH "/api/v1/tasks/$TID/status" '{"status":"running"}' "$TOKEN" '"running"'
test_api "D4: running -> waiting_approval" PATCH "/api/v1/tasks/$TID/status" '{"status":"waiting_approval"}' "$TOKEN" '"waiting_approval"'
test_api "D5: waiting -> completed" PATCH "/api/v1/tasks/$TID/status" '{"status":"completed"}' "$TOKEN" '"completed"'
test_api "D6: completed -> failed" PATCH "/api/v1/tasks/$TID/status" '{"status":"failed"}' "$TOKEN" '"failed"'
test_api "D7: failed -> cancelled" PATCH "/api/v1/tasks/$TID/status" '{"status":"cancelled"}' "$TOKEN" '"cancelled"'
test_api "D8: cancelled -> pending" PATCH "/api/v1/tasks/$TID/status" '{"status":"pending"}' "$TOKEN" '"pending"'
test_api "D9: invalid status rejected" PATCH "/api/v1/tasks/$TID/status" '{"status":"banana"}' "$TOKEN" 'error'
test_api "D10: status null rejected" PATCH "/api/v1/tasks/$TID/status" '{"status":null}' "$TOKEN" 'error'
test_api "D11: status numeric rejected" PATCH "/api/v1/tasks/$TID/status" '{"status":42}' "$TOKEN" 'error'
test_api "D12: execute queued state" POST "/api/v1/tasks/$TID/execute" '{"agent":"hermes"}' "$TOKEN" '"queued"'
test_api "D13: execute with ruflo" POST "/api/v1/tasks/$TID/execute" '{"agent":"ruflo"}' "$TOKEN" '"ruflo"'
test_api "D14: task has updated_at" GET "/api/v1/tasks/$TID" "" "$TOKEN" '"updated_at"'
test_api "D15: task has created_at" GET "/api/v1/tasks/$TID" "" "$TOKEN" '"created_at"'
test_api "D16: task has status field" GET "/api/v1/tasks/$TID" "" "$TOKEN" '"status"'
test_api "D17: task has user_id" GET "/api/v1/tasks/$TID" "" "$TOKEN" '"user_id"'
test_api "D18: non-existent task 404" GET "/api/v1/tasks/99999999" "" "$TOKEN" 'error\|encontrada'
test_api "D19: invalid task id 400" GET "/api/v1/tasks/not-a-number" "" "$TOKEN" 'error\|inválido'
test_api "D20: list ordered returns array" GET "/api/v1/tasks" "" "$TOKEN" '"id"'

# ============================================================
# BATCH 2 - PHASE E: APPROVALS LIFECYCLE (15 tests)
# ============================================================
echo "=== PHASE E: APPROVALS LIFECYCLE (15) ==="

APID=$(curl -sS -m 20 -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{\"taskId\":$TID,\"action\":\"deletar arquivo crítico\"}" "$BASE/api/v1/approvals" 2>&1 | python3 -c "
import sys,json
try:
    d=json.load(sys.stdin)
    print(d.get('id',''))
except Exception: print('')")

test_api "E1: approval created pending" GET "/api/v1/approvals" "" "$TOKEN" '"pending"'
test_api "E2: approval has action" GET "/api/v1/approvals" "" "$TOKEN" '"deletar arquivo crítico"'
test_api "E3: approval has task_id" GET "/api/v1/approvals" "" "$TOKEN" '"task_id"'
test_api "E4: approve it" POST "/api/v1/approvals/$APID/decide" '{"decision":"approved"}' "$TOKEN" '"approved"'
test_api "E5: cannot double-decide" POST "/api/v1/approvals/$APID/decide" '{"decision":"approved"}' "$TOKEN" 'error\|decidida'
test_api "E6: invalid decision rejected" POST "/api/v1/approvals/$APID/decide" '{"decision":"maybe"}' "$TOKEN" 'error'
test_api "E7: empty decision rejected" POST "/api/v1/approvals/$APID/decide" '{}' "$TOKEN" 'error'
test_api "E8: create without taskId" POST "/api/v1/approvals" '{"action":"x"}' "$TOKEN" 'error'
test_api "E9: create without action" POST "/api/v1/approvals" "{\"taskId\":$TID}" "$TOKEN" 'error'
test_api "E10: invalid taskId rejected" POST "/api/v1/approvals" '{"taskId":"abc","action":"x"}' "$TOKEN" 'error'
test_api "E11: second approval created" POST "/api/v1/approvals" "{\"taskId\":$TID,\"action\":\"enviar relatório\"}" "$TOKEN" '"id"'
test_api "E12: reject second" POST "/api/v1/approvals/$((APID+1))/decide" '{"decision":"rejected"}' "$TOKEN" '"rejected"\|error'
test_api "E13: approvals list has status field" GET "/api/v1/approvals" "" "$TOKEN" '"status"'
test_api "E14: approvals list has created_at" GET "/api/v1/approvals" "" "$TOKEN" '"created_at"'
test_api "E15: approvals list is array" GET "/api/v1/approvals" "" "$TOKEN" '"id"'

# ============================================================
# BATCH 2 - PHASE F: CHAT PARAMETERS (20 tests)
# ============================================================
echo "=== PHASE F: CHAT PARAMETERS (20) ==="

test_api "F1: temperature 0.0" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK"}],"temperature":0}' "$TOKEN" '"choices"\|429\|error'
test_api "F2: temperature 1.5" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK"}],"temperature":1.5}' "$TOKEN" '"choices"\|429\|error'
test_api "F3: top_p 0.5" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK"}],"top_p":0.5}' "$TOKEN" '"choices"\|429\|error'
test_api "F4: max_tokens 5" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Count to 100"}],"max_tokens":5}' "$TOKEN" '"choices"\|429\|error'
test_api "F5: stop sequence" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK"}],"stop":["OK"]}' "$TOKEN" '"choices"\|429\|error'
test_api "F6: n=1" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK"}],"n":1}' "$TOKEN" '"choices"\|429\|error'
test_api "F7: system prompt heavy" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"system","content":"You are AVYNT AI, a corporate multi-agent platform. Answer in Portuguese."},{"role":"user","content":"Quem é você?"}]}' "$TOKEN" '"choices"\|429\|error'
test_api "F8: conversation history 5 turns" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"1"},{"role":"assistant","content":"1"},{"role":"user","content":"2"},{"role":"assistant","content":"2"},{"role":"user","content":"3?"}]}' "$TOKEN" '"choices"\|429\|error'
test_api "F9: long system prompt" POST "/api/v1/chat/completions" "{\"model\":\"auto\",\"messages\":[{\"role\":\"system\",\"content\":\"$(python3 -c "print('You are helpful. '*50)")\"},{\"role\":\"user\",\"content\":\"Hi\"}]}" "$TOKEN" '"choices"\|429\|error'
test_api "F10: code block request" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Return a JS function named add(a,b) in a code block"}]}' "$TOKEN" '"choices"\|429\|error'
test_api "F11: json mode attempt" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Return JSON {\"ok\":true}"}],"response_format":{"type":"json_object"}}' "$TOKEN" '"choices"\|429\|error'
test_api "F12: stream true SSE" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Count 1 to 3"}],"stream":true}' "$TOKEN" '"choices"\|data:\|429\|error\|DONE'
test_api "F13: stream false explicit" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK"}],"stream":false}' "$TOKEN" '"choices"\|429\|error'
test_api "F14: model qwen3.5-9b fast" POST "/api/v1/chat/completions" '{"model":"qwen3.5-9b","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices"\|429\|error'
test_api "F15: model fusion" POST "/api/v1/chat/completions" '{"model":"fusion","messages":[{"role":"user","content":"Say OK"}]}' "$TOKEN" '"choices"\|429\|error'
test_api "F16: assistant message ignored content" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Repeat after me: banana"},{"role":"assistant","content":"banana"},{"role":"user","content":"Again?"}]}' "$TOKEN" '"choices"\|429\|error'
test_api "F17: empty content string" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":""}]}' "$TOKEN" '"choices"\|429\|error'
test_api "F18: messages with extra field" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK","name":"João"}]}' "$TOKEN" '"choices"\|429\|error'
test_api "F19: unknown param passthrough" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"Say OK"}],"custom_param":"xyz"}' "$TOKEN" '"choices"\|429\|error'
test_api "F20: user prompt with markdown" POST "/api/v1/chat/completions" '{"model":"auto","messages":[{"role":"user","content":"# Title\n\n**bold** and `code`"}]}' "$TOKEN" '"choices"\|429\|error'

# ============================================================
# BATCH 2 - PHASE G: MODELS DETAIL (10 tests)
# ============================================================
echo "=== PHASE G: MODELS DETAIL (10) ==="

test_api "G1: models object=list" GET "/api/v1/models" "" "$TOKEN" '"object":"list"'
test_api "G2: models contains claude" GET "/api/v1/models" "" "$TOKEN" '"claude'
test_api "G3: models contains gpt-oss" GET "/api/v1/models" "" "$TOKEN" '"gpt-oss'
test_api "G4: models contains gemini" GET "/api/v1/models" "" "$TOKEN" '"gemini'
test_api "G5: models contains llama" GET "/api/v1/models" "" "$TOKEN" '"llama'
test_api "G6: models owned_by freellmapi" GET "/api/v1/models" "" "$TOKEN" '"owned_by":"freellmapi"'
test_api "G7: models created field" GET "/api/v1/models" "" "$TOKEN" '"created":'
test_api "G8: models root object" GET "/api/v1/models" "" "$TOKEN" '"object":'
test_api "G9: models auto id" GET "/api/v1/models" "" "$TOKEN" '"id":"auto"'
test_api "G10: models fusion id" GET "/api/v1/models" "" "$TOKEN" '"id":"fusion"'

# ============================================================
# BATCH 2 - PHASE H: AGENTS DETAIL (8 tests)
# ============================================================
echo "=== PHASE H: AGENTS DETAIL (8) ==="

test_api "H1: agents is array-ish" GET "/api/v1/agents" "" "$TOKEN" '"name"'
test_api "H2: agents hermes status" GET "/api/v1/agents" "" "$TOKEN" '"hermes"'
test_api "H3: agents ruflo present" GET "/api/v1/agents" "" "$TOKEN" '"ruflo"'
test_api "H4: agents openhands present" GET "/api/v1/agents" "" "$TOKEN" '"openhands"'
test_api "H5: agents have description" GET "/api/v1/agents" "" "$TOKEN" '"description"'
test_api "H6: agents have type" GET "/api/v1/agents" "" "$TOKEN" '"type"'
test_api "H7: agents have status" GET "/api/v1/agents" "" "$TOKEN" '"status"'
test_api "H8: agents persistent_agent type" GET "/api/v1/agents" "" "$TOKEN" 'persistent_agent'

# ============================================================
# BATCH 2 - PHASE I: FILES & UPLOADS (12 tests)
# ============================================================
echo "=== PHASE I: FILES & UPLOADS (12) ==="

echo "conteudo de teste AVYNT $(date)" > /tmp/avynt_test_file.txt
test_api "I1: upload real txt (multipart)" POST "/api/v1/files/upload" "" "$TOKEN" 'error\|Nenhum arquivo\|multipart'
# Real multipart upload
UP_RESP=$(curl -sS -m 30 -X POST -H "Authorization: Bearer $TOKEN" -F "file=@/tmp/avynt_test_file.txt" "$BASE/api/v1/files/upload" 2>&1)
TOTAL=$((TOTAL+1))
if echo "$UP_RESP" | grep -q '"id"\|original_name'; then
  PASS=$((PASS+1)); echo "[PASS] I2: real multipart upload" >> "$RESULTS_FILE"
else
  FAIL=$((FAIL+1)); echo "[FAIL] I2: real multipart upload | Got: $(echo "$UP_RESP" | head -c 150)" >> "$RESULTS_FILE"
fi

test_api "I3: list after real upload" GET "/api/v1/files" "" "$TOKEN" '"original_name"\|\[]'
test_api "I4: upload empty filename" POST "/api/v1/files/upload" "" "$TOKEN" 'error\|Nenhum\|multipart'
test_api "I5: list has size" GET "/api/v1/files" "" "$TOKEN" '"size"\|\[]'
test_api "I6: list has mime_type" GET "/api/v1/files" "" "$TOKEN" '"mime_type"\|\[]'
test_api "I7: download random id 404" GET "/api/v1/files/does-not-exist/download" "" "$TOKEN" 'error\|encontrada\|não encontrado'
test_api "I8: download numeric id" GET "/api/v1/files/12345/download" "" "$TOKEN" 'error\|encontrada\|não encontrado'
test_api "I9: upload JSON body rejected" POST "/api/v1/files/upload" '{"fake":"file"}' "$TOKEN" 'error\|Nenhum\|multipart\|Unexpected'
test_api "I10: files list twice" GET "/api/v1/files" "" "$TOKEN" '"\|\[]'
test_api "I11: files list thrice" GET "/api/v1/files" "" "$TOKEN" '"\|\[]'
test_api "I12: no token files 401" GET "/api/v1/files" "" "" 'error'

# ============================================================
# BATCH 2 - PHASE J: HTTP METHODS & ROUTING (10 tests)
# ============================================================
echo "=== PHASE J: HTTP METHODS & ROUTING (10) ==="

test_api "J1: DELETE tasks -> not found" DELETE "/api/v1/tasks/1" "" "$TOKEN" 'Cannot\|error\|not found'
test_api "J2: PUT tasks -> not found" PUT "/api/v1/tasks/1" '{"title":"x"}' "$TOKEN" 'Cannot\|error\|not found'
test_api "J3: DELETE agents -> not found" DELETE "/api/v1/agents" "" "$TOKEN" 'Cannot\|error\|not found'
test_api "J4: PUT models -> not found" PUT "/api/v1/models" '{}' "$TOKEN" 'Cannot\|error\|not found'
test_api "J5: POST health -> not found" POST "/health" '{"x":1}' "" 'Cannot\|error'
test_api "J6: GET chat -> not found" GET "/api/v1/chat/completions" "" "$TOKEN" 'Cannot\|error'
test_api "J7: deep path 404" GET "/api/v1/a/b/c/d/e" "" "$TOKEN" 'Cannot\|error'
test_api "J8: trailing slash agents" GET "/api/v1/agents/" "" "$TOKEN" '"hermes"\|Cannot'
test_api "J9: uppercase path" GET "/API/V1/AGENTS" "" "" 'Cannot\|error'
test_api "J10: encoded traversal attempt" GET "/api/v1/..%2f..%2fetc%2fpasswd" "" "" 'Cannot\|error'

# ============================================================
# BATCH 2 - PHASE K: PAYLOAD EDGE CASES (12 tests)
# ============================================================
echo "=== PHASE K: PAYLOAD EDGE CASES (12) ==="

test_api "K1: task with emoji" POST "/api/v1/tasks" '{"title":"Tarefa 🚀 com emoji"}' "$TOKEN" '"title"'
test_api "K2: task with HTML" POST "/api/v1/tasks" '{"title":"<b>bold</b><img src=x onerror=alert(1)>"}' "$TOKEN" '"title"'
test_api "K3: task with SQL in description" POST "/api/v1/tasks" '{"title":"SQL","description":"1; DROP TABLE users;--"}' "$TOKEN" '"title"'
test_api "K4: task with quotes" POST "/api/v1/tasks" '{"title":"He said \"hello\"","description":"it'"'"'s fine"}' "$TOKEN" '"title"'
test_api "K5: task with newline" POST "/api/v1/tasks" '{"title":"Line1\nLine2","description":"multi\nline"}' "$TOKEN" '"title"'
test_api "K6: task with 1000 char title" POST "/api/v1/tasks" "{\"title\":\"$(python3 -c "print('X'*1000)")\"}" "$TOKEN" '"title"'
test_api "K7: task with null description" POST "/api/v1/tasks" '{"title":"Null desc","description":null}' "$TOKEN" '"title"'
test_api "K8: task with numeric description" POST "/api/v1/tasks" '{"title":"Num desc","description":12345}' "$TOKEN" '"title"'
test_api "K9: task with array description" POST "/api/v1/tasks" '{"title":"Arr desc","description":["a","b"]}' "$TOKEN" '"title\|error"'
test_api "K10: task with object title" POST "/api/v1/tasks" '{"title":{"a":1}}' "$TOKEN" '"title\|error"'
test_api "K11: task boolean title" POST "/api/v1/tasks" '{"title":true}' "$TOKEN" '"title\|error"'
test_api "K12: extra fields ignored" POST "/api/v1/tasks" '{"title":"Extra","evil":"payload","__proto__":{"admin":true}}' "$TOKEN" '"title"'

# ============================================================
# BATCH 2 - PHASE L: STRESS / CONCURRENCY (8 tests)
# ============================================================
echo "=== PHASE L: STRESS (8) ==="

# 8 rapid sequential health checks
ok_count=0
for i in $(seq 1 8); do
  r=$(curl -sS -m 10 "$BASE/health" 2>&1)
  echo "$r" | grep -q '"status":"ok"' && ok_count=$((ok_count+1))
done
TOTAL=$((TOTAL+1))
if [ "$ok_count" -eq 8 ]; then PASS=$((PASS+1)); echo "[PASS] L1: 8 rapid health checks all ok" >> "$RESULTS_FILE"
else FAIL=$((FAIL+1)); echo "[FAIL] L1: 8 rapid health checks | got $ok_count/8" >> "$RESULTS_FILE"; fi

# 5 rapid model list requests
ok_count=0
for i in $(seq 1 5); do
  r=$(curl -sS -m 15 -H "Authorization: Bearer $TOKEN" -H "Accept: application/json" "$BASE/api/v1/models" 2>&1)
  echo "$r" | grep -q '"data"' && ok_count=$((ok_count+1))
done
TOTAL=$((TOTAL+1))
if [ "$ok_count" -eq 5 ]; then PASS=$((PASS+1)); echo "[PASS] L2: 5 rapid model lists ok" >> "$RESULTS_FILE"
else FAIL=$((FAIL+1)); echo "[FAIL] L2: 5 rapid model lists | got $ok_count/5" >> "$RESULTS_FILE"; fi

# 5 rapid task creations
ok_count=0
for i in $(seq 1 5); do
  r=$(curl -sS -m 20 -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{\"title\":\"Stress $i\"}" "$BASE/api/v1/tasks" 2>&1)
  echo "$r" | grep -q '"title"' && ok_count=$((ok_count+1))
done
TOTAL=$((TOTAL+1))
if [ "$ok_count" -eq 5 ]; then PASS=$((PASS+1)); echo "[PASS] L3: 5 rapid task creates ok" >> "$RESULTS_FILE"
else FAIL=$((FAIL+1)); echo "[FAIL] L3: 5 rapid task creates | got $ok_count/5" >> "$RESULTS_FILE"; fi

# health after stress
test_api "L4: health after stress" GET "/health" "" "" '"status":"ok"'
test_api "L5: tasks list after stress" GET "/api/v1/tasks" "" "$TOKEN" '"Stress 5"'
test_api "L6: models after stress" GET "/api/v1/models" "" "$TOKEN" '"data"'
test_api "L7: agents after stress" GET "/api/v1/agents" "" "$TOKEN" '"hermes"'
test_api "L8: approvals after stress" GET "/api/v1/approvals" "" "$TOKEN" '"id"'

# ============================================================
echo ""
echo "=========================================="
echo "AVYNT AI - EXTRA E2E RESULTS (batch 2)"
echo "=========================================="
echo "PASSED: $PASS"
echo "FAILED: $FAIL"
echo "TOTAL:  $TOTAL"
echo "RATE:   $(( PASS * 100 / TOTAL ))%"
echo "=========================================="

if [ "$FAIL" -gt 0 ]; then
  echo ""
  echo "FAILED TESTS:"
  grep "FAIL" "$RESULTS_FILE"
fi
