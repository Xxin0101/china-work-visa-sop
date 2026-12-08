# 外国人来华工作许可及签证办理全景图 · V2.1

沿用原 V2.1 目录、四大流程、日期计算和 CSV。前端为 GitHub Pages；身份验证、数据、审计为 Supabase；没有 Cloudflare 运行依赖。

## 隐私边界

本仓库只包含登录页、原有样式和通用交互。完整原始正文可能含有个案事实，因此整体存于受 RLS 保护的 `visa_documents`，登录并确认个案成员资格后才加载。节点、181 项任务及日期另外逐字段保存。原文及导入 SQL 只在本机 `.private/`，不得上传、放入 Actions artifact 或提交 Git。

网站公开标题使用通用名称，个案完整名称由数据库加载。`dist/` 是唯一允许发布的目录。Publishable/anon key 可公开，但 Service Role、管理 token、密码绝不可放入 GitHub 变量或前端。

## 本地构建与部署

1. `npm ci && npm test`。
2. 免费 Supabase 项目中执行 `supabase/schema.sql`。
3. 在受信任的本机运行 `node scripts/import-source.mjs /absolute/path/to/V2.1.html`，再运行 `node scripts/private-sql.mjs`。在 Supabase SQL Editor 执行本机生成的 `.private/import.sql`。导入是初始迁移，不会覆盖已存在记录。
4. Authentication 设置中关闭 **Allow new users to sign up**、匿名登录。仅管理员创建/邀请用户。站点 URL 设为实际 GitHub Pages URL。
5. 按下节授权成员。RLS 拒绝未加入个案的账号；仅创建 Auth 用户并不授予个案权限。
6. GitHub 仓库变量：`SUPABASE_URL` 和 `SUPABASE_PUBLISHABLE_KEY`。仅使用 publishable key 或 legacy anon key。
7. Settings → Pages → Source 选择 GitHub Actions。推送 main 自动构建并部署，未配置后端时 CI 会拒绝发布。

无需公开注册，协作者无需 GitHub 账号。Supabase 免费项目可能暂停；暂停后的恢复必须在控制台操作，页面会明确显示连接失败。

## 添加账号

管理员在 Supabase → Authentication → Users 中创建用户，使用独立邮箱和密码（或通过正式邮箱邀请）。不要给业务协作者数据库管理权限。

管理员在 SQL Editor 查询 `select id,title from public.visa_cases;`，找到个案 UUID，再执行：

```sql
insert into public.visa_members(case_id,user_id,role)
select '替换为个案 UUID'::uuid, id, 'editor'
from auth.users where email = '替换为用户邮箱'
on conflict(case_id,user_id) do update set role=excluded.role;
```

三方各用独立账号；只读成员使用 `viewer`。删除成员行撤销数据库读取和写入权限，但已读取到设备的信息无法追溯撤回。公开注册关闭和成员授权要同时检查。

## 同步规则

每个节点、任务单独一行；数据库 RPC 对单个 JSON 字段执行原子更新，不回写整表。不同字段不会互相覆盖，同一字段以数据库最后成功写入为准。Realtime 收到变更后刷新，5 秒轮询作为补充。输入期间提示未同步，失焦/更改时提交；只有数据库确认后才显示保存成功。未提交内容保留在当前页面内存中，断网时请勿关闭页面。退出登录会清理正文和内存状态。

每次写入由数据库触发器记录操作人、时间、字段、前后值。客户端不能修改或伪造审计记录；审计查询也受 RLS 保护。

## 备份

CSV 只用于业务查看，不是完整数据库备份。在可信本机使用 Supabase CLI `supabase db dump --db-url "$SUPABASE_DB_URL" --data-only -f visa-backup.sql`，数据库连接串由管理员安全保存，不写入仓库。备份需要包含 `visa_cases`、`visa_documents`、`visa_nodes`、`visa_tasks`、`visa_fields`、`visa_members`、`visa_audit`；登录账号/身份恢复须按 Supabase Auth 的独立备份恢复流程处理，不要仅凭业务表备份声称账号可恢复。备份文件按个案隐私资料保护，定期在独立测试项目演练恢复。

## 验收

- 在未登录状态运行首页“测试连接”：数据库应拒绝读取，登录服务应可连接。
- 三个授权账号分别使用独立浏览器/无痕窗口：勾选、日期、备注、材料内容更新应在实时事件或 5 秒轮询后显示。
- 同时编辑不同节点/字段，刷新并更换设备验证持久化。
- 使用无成员权限的账号确认不能加载正文；viewer 写入 RPC 应被拒绝。
- 断网修改，确认出现未同步提示，恢复连接后验证补交。
- 手机/电脑分别检查导航、表格和日期倒推。
- **中国大陆无 VPN 验收待用户组织实测**：测试者关闭 Shadowrocket/VPN/系统代理，记录省市、运营商、时间、页面加载、登录、数据库读写、实时连接和轮询结果。页面可开不代表后端可达；单次通过不代表所有运营商长期稳定。发现不可达时暂停推广，不更换地址掩盖失败。
