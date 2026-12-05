# 睿光 CRM · Agent 接入包

将 MCP 连接与业务 Skill 一起交给你的 Agent。仓库仅包含公开接入资料，不包含 CRM 源码、客户数据或真实 Token。

在 CRM「AI 能力」点击 **「复制一键接入指令」**，先把不含 Token 的指令发给新 AI。它会读取官方接入包，检查客户端、安装 Skill 并准备连接。等它提示“已准备好，请发送这个 AI 对应的 CRM Token”时，你再创建对应助手或使用已有有效凭据，把 Token 单独发进同一个对话框；AI 完成配置后实际调用 `crm_capabilities` 验证。

具备配置能力的 AI 会自动完成这些步骤；平台要求用户手动建立连接时，AI 会先说明限制和剩余步骤，不提前索要无法使用的 Token。详细流程见 [AGENT_SETUP.md](AGENT_SETUP.md)。已接入的 AI 使用「复制更新指令」，保留原连接和有效 Token，无需重新部署。

- MCP：`https://crm.rigvon.cn:8443/api/mcp`，Streamable HTTP / Bearer Token。
- 业务 Skill：[rigvon-crm/SKILL.md](rigvon-crm/SKILL.md)。需连同 references 目录安装。
- 自动安装说明：[AGENT_SETUP.md](AGENT_SETUP.md)。
- 机器可读清单：[manifest.json](manifest.json)。
- 手动接入与排错：[接入说明.md](接入说明.md)。

客户端必须支持远程 MCP 和自定义认证 Header。具备文件/配置工具的 Agent 可以自动安装；普通聊天窗口和受限 Bot 不一定具有这些能力。Skill 安装与 MCP 连接分别验证，不能只读了文档就报告成功。

分享给别人时只分享本仓库或不含凭据的接入指令。由 CRM 管理员为获授权的使用者/连接创建独立 Token，不分享自己的 Token。Grok Bot 同一账号的多个 Bot 可能共享连接器，不能仅凭 Bot 名字断言凭据和权限已隔离。

能力由 CRM 服务端实时返回。开放全业务操作，禁止源码、SQL、部署、账号及 Token 管理；删除、清空、作废和移除已有明细仍需 CRM 管理员确认。接入测试只读取能力清单，不改业务数据。

## v1.3.0 历史更新 · 2026-11-16

新增[报价配置与图纸盘点](rigvon-crm/references/quoting.md)：有图按空间盘点，无图按需求做明确标注的初步配置；按系统/楼层归类，检查协议与配套，保存后回读核对。费用和成本继续由 CRM 处理。

已接入的 WorkBuddy 或其他 Agent：在 CRM「AI 能力」点击「复制更新指令」，更新完整 Skill（含 references/quoting.md）并只读验证 crm_capabilities。该次仅更新报价指南，未调整权限；后续 v1.4.0 的接入与下载方式见下方。


## v1.4.0 历史更新（2026-11-16）

配套 MCP 能力 v1.1.0：日常业务直接执行，删除类操作继续确认；下载报价/PDF/Excel 使用服务器签发的短时文件链接，无需获取连接器 Token。v1.3.0 的报价配置与图纸盘点指南完整保留。

已接入的 Agent 使用 CRM「复制更新指令」更新 Skill 并刷新 MCP 工具列表；无需重新生成 Token。只读连接验证不自动制作测试单据。

## v1.5.0 历史更新（2026-11-16）

配套 MCP 能力 v1.2.0：新增报价整单批量分组与局部移组。建组、分配和排序原子执行；只修改分组和顺序，保留数量、价格、折扣及服务费。整单默认完整覆盖，局部保留未指定条目，重复请求沿用幂等机制。原有便捷下载和日常业务权限继续保留。

在 CRM「AI 能力」复制更新指令给 Agent，更新完整 Skill，并只读验证 crm_capabilities 与两个分组操作的 schema；旧 Token 继续使用。

## 历史版本：Skill v1.6.0 / MCP v1.3.0（2026-11-22）

补齐台账收款数组与联系人、字段校验定位、结算一次建单与按ID局部更新、稳定明细ID、执行回执最新版本/计算结果、审批原因与撤回、跨组批量添加、库存转报价产品、图片URL转存和手动分类保留。搜索区分命中/全库统计；保留下载短时链接、现有权限和审批规则。

CRM 同步优化字段级 AI 来源、手机列表、深色显示与系统保存文件入口；标记仅内部显示。复制“更新指令”给 Agent，刷新工具后实际调用 crm_capabilities 验证 v1.3.0，再只读 describe 验证 patchSettlementAction、createHistoricalSaleAction、updateProductAction 等新契约。已有 Token 继续使用，无需重置。

## Skill v1.7.0 / MCP v1.4.0（2026-11-23）

新增独立收据管理模块：查询收据及实际收款来源、关联开具、无需客户或台账的独立开具、作废、删除、PDF/Excel 下载。见 [收据指南](rigvon-crm/references/receipts.md)。开具不重复记账，删除不影响原收款且需 CRM 审批。导出标题统一为“收据”。复用现有连接与 Token，更新完整 Skill 后，只读验证 crm_capabilities 与收据操作 schema。

## Skill v1.8.0 / MCP v1.5.0

方案设计支持客户关联、A3 图纸标绘和产品线路计量。保存前读取最新修订，保留标注及点位属性。米制线路校准或确认手工数量后可生成报价。

## Skill v1.9.0 / MCP v1.6.0

报销支持未报销、已发送、已报销三个状态。已发送表示资料已提交，金额仍计入待报销。更新 Skill 并刷新工具后，可通过 `crm_describe_operation` 核对单笔新增和修改的状态选项。

## Skill v1.10.0 / MCP v1.7.0

方案支持点位底图、逐层类别可见性和线路缩放。保存方案前先读取完整 document 和 revision，隐藏类别仍计入设备清单和报价。清空方案点位需确认。已接入的 Agent 用「复制更新指令」更新 Skill 并刷新工具，通过 crm_describe_operation 查看 saveDesign 的图纸字段。

## Skill v1.10.1 / MCP v1.7.1（2026-11-27）

修复项目核算嵌套数量、提成比例及负责人未保存的问题；统一校验、按稳定标识合并明细，省略值保留，保存后在事务内回读校验，失败整单回滚。修复已有送货单更新时缺失版本，自动从通过 preconditions 的详情传递 updatedAt。操作示例见 [业务流程](rigvon-crm/references/workflows.md)。现有 Token 继续使用，在「AI 能力」复制更新指令更新完整 Skill、刷新工具，只读核对 crm_capabilities 为 1.7.1 及两个保存操作的 schema。

## Skill v1.11.0 / MCP v1.7.1（2026-11-27）

接入改为先发送通用指令、AI 准备好后再提供 Token。允许 Agent 使用用户在本次授权对话中提供的 Token 配置当前客户端；优先凭据存储，支持用户私有配置作为备选。分别验证 Skill 加载和实际 MCP 调用。公开指令及下载包不含凭据，CRM 业务权限和服务端 Token 管理保持不变。已有 Agent 复制更新指令即可沿用新指南，无需换 Token 或重建连接。

## Skill v1.12.0 / MCP v1.8.0（2026-11-27）

方案设计增加灯具固定符号与安装面配色、点位旋转、分类独立底图。网页支持普通滚轮缩放、独立属性面板、两种确认清空和保存冲突合并。保存契约及计米规则见 rigvon-crm/references/workflows.md。已有连接和有效 Token 继续使用；复制更新指令更新完整 Skill、刷新 MCP，再只读调用 crm_capabilities 和 crm_describe_operation(saveDesign) 核对新版本与字段。

本版方案支持磁吸轨道画线、机柜模型、柜内/配套设备清单，以及每件设备独立的我方/他方供货范围。默认我方供货；他方供货保留图纸、排除报价，关联电源仍单独计价。图框采用用户提供的睿光智能品牌原图。


## Skill v1.13.0 / MCP v1.9.0（2026-11-27）

方案新增点位 `iconScale`，画布与 PDF 同步尺寸，报价数量不变。网页支持当前标签页打开、中键平移、拖动旋转、单端延长、自动对齐吸附、组件选型及文字再编辑。已有连接和有效 Token 继续使用；复制更新指令更新 Skill，刷新工具并只读核对 crm_capabilities 与 saveDesign schema。

## Skill v1.15.0 / MCP v1.10.0（2026-11-27）

方案改为分类图纸，PDF 不再追加楼层总图；勾选分类决定图纸显示与导出，隐藏不减少设备报价。修复嵌套 CAD 图框裁剪及慢网底图加载，新增 Keynote 式鼠标、键盘与双指操作。已有连接和 Token 继续使用；发送复制更新指令更新 Skill 并刷新工具。详情见 [方案工作流程](rigvon-crm/references/workflows.md)。

## Skill v1.16.0 / MCP v1.11.0（2026-11-27）

报价 PDF/Excel 新增“仅显示折后总额”：保留设备与数量，隐藏单价、小计、原总价及费用拆分；Excel 同时移除内部核算和隐藏价格数据。合同附带报价可逐项选择同组显示选项，保存后应用到附件快照。客户定稿入口保留在客户详情，客户列表不再显示。Option 拖拽复制时原图标保持原位。

已有连接和 Token 继续使用。复制 CRM 的更新指令，更新完整 Skill 并刷新工具；用 `crm_capabilities` 核对 MCP v1.11.0，再调用 `crm_describe_operation(saveContractAction)` 核对 `attachmentQuoteExportOptions`。导出示例见报价指南，合同保存示例见业务流程。

## Skill v1.17.0 / MCP v1.12.0（2026-11-27）

报价 PDF、Excel 及合同报价附件改为独立的正向显示选项：单价、原价、折后总额、设备合价、房间小计、折扣、服务费及调整明细，勾选才显示。Excel 的内部核算另行控制，未选的结构化价格不会写入隐藏单元格。旧 onlyFinalTotal 参数仍兼容并展开为独立选项。横版合同沿用竖版的封面图片、字体和黑金配色；企业合同使用公司注册地址、税号和对公银行账号。

已有 Token 和连接继续使用。更新完整 Skill 并刷新工具；调用 `crm_capabilities` 核对 1.12.0，调用 `crm_describe_operation(saveContractAction)` 核对附件显示字段。详见报价指南及业务流程。

## Skill v1.18.0 / MCP v1.13.0（2026-11-28）

合同新增可编辑的 KNX 系统保修年限 systemWarrantyYears，1–99 整年，默认 5 年；保存后竖版及横版 PDF 同步使用该值。硬件设备的保修期限及范围按对应生产厂商政策执行；不再承诺所有硬件免费更换固定年限。旧客户端省略该字段时保留已有值。

更新 Skill 并刷新 MCP 工具；现有 Token 继续使用。调用 crm_capabilities 核对 1.13.0，再调用 crm_describe_operation(saveContractAction) 检查 systemWarrantyYears。

## 历史版本 Skill v1.19.0 / MCP v1.14.0（2026-11-28）

合同支持两笔或三笔付款，三笔固定 50%/40%/10%，尾款为调试完成后默认 3 个工作日内，可修改天数；PDF 与 Word 同步。新增可编辑合同 Word 正文导出，附件仍只随 PDF 合并。报价与合同报价附件新增显示系统介绍页开关，取消后从费用总览开始，按章节省略而非固定裁剪十页。

复用已有连接和 Token。更新完整 Skill 并刷新 MCP 工具，用 `crm_capabilities` 核对 1.14.0；`crm_describe_operation(saveContractAction)` 核对付款字段和附件介绍页选项。Word 使用 `crm_export_link` 的 `format:"docx"`，仅合同支持。

## Skill v1.19.1 / MCP v1.14.1（2026-11-29）

报价 PDF 的设备下方不再重复标价或折扣；实际设备优惠合计与整单折扣集中到费用总览，没有优惠不显示对应行。原价相同时不重复汇总，金额计算与独立开关不变。合同报价附件重新保存后采用同样规则；Excel 保留原有列。详见报价指南。

复用已有连接和 Token。更新完整 Skill 并刷新 MCP 工具，用 `crm_capabilities` 核对 1.14.1，再查看 `crm_export_link` 的 showOriginalPrice/showDiscount 描述；不需要为接入验证修改业务报价或合同。

## 历史版本 Skill v1.19.2 / MCP v1.14.2（2026-11-29）

慢网文件下载支持 `Range` 与强 `ETag` 校验。续传携带原 `ETag` 的 `If-Range`；仅当返回 `206`、相同 `ETag` 且 `Content-Range` 起点等于已接收字节数时追加。返回 `200` 表示完整文件，必须丢弃旧片段重新保存，避免混合不同版本。完成后校验总长度；`ETag` 为 `"sha256-…"` 时可校验完整文件 SHA-256。PDF、Word 和 Excel 的打包信息已稳定化，不因重新导出时间而变化。正文业务日期不受影响。

签名下载链接继续最多有效 15 分钟，每段请求仍重新检查权限；过期或权限错误时先核对原因，需新链接时再次调用 `crm_export_link`。不要改动链接参数，不需要读取、重置或额外提供连接器 Token。复用现有连接，更新完整 Skill 并刷新工具，用 `crm_capabilities` 核对 `1.14.2`。仅实际保存完整文件后才报告下载完成。

## 历史版本 Skill v1.19.3 / MCP v1.14.3（2026-11-30）

项目核算明确区分新建与保存：新建调用 `createInstallationCalculationAction`，不要给 `saveInstallationCalculationAction` 传空 ID。新建后从执行结果取得 ID，读取最新 version，再保存 8 品类数量与 7 角色提成；操作描述返回完整标准品类、角色和顺序。修复 linked 新建时 `historicalSaleId` 被误判为未知字段。空 ID、品类、角色和固定单价错误返回具体 path 与修正指引。金额算法、标准费用、权限和审批规则不变。

按2026-12-05最新规则：列表/卡片的大彩框保留已证实的AI生成历史，后续人工修改不移除；详情中字段小彩框仅跟随该字段最近修改者，人工改过的小项去框，未改的AI字段保留。纯人工记录展示有审计依据的创建/修改人，不加AI彩框；历史未记录的信息不猜测。助手图标按固定ID读取最新选择，不改写历史审计。以上标记仅系统内部显示，不进入客户导出。

复用已有连接和 Token。在 CRM「AI 能力」复制更新指令，更新完整 Skill 并刷新工具；调用 `crm_capabilities` 核对 `1.14.3`，分别 describe 新建和保存核算单。已成功新建时不要重复新建；先按返回 ID 回读。失败请求修正后使用新的 requestKey，不猜 ID，不绕过版本校验。


## 历史版本 Skill v1.19.4 / MCP v1.14.3（2026-12-02）

正式 CRM 已迁移至群晖，入口为 `https://crm.rigvon.cn:8443`，MCP 为 `https://crm.rigvon.cn:8443/api/mcp`。已有连接只更新服务器 URL，保留原有效 Token、连接名称、权限与其他配置；不重复建连接、不重置 Token、不启用已停用助手。旧地址不再用于业务操作。

更新完整 Skill 与 references 后，在实际客户端调用 `crm_capabilities`，核对 MCP `1.14.3` 及原助手身份。无法自动编辑连接的宿主需要用户把服务器 URL 加上 `:8443`；配置保存后仍需实际调用。签名下载链接使用新的带端口域名，旧下载链接请重新生成。不要将群晖 SSH、DSM 或数据库凭据用于 MCP。

## 历史版本 Skill v1.19.5 / MCP v1.14.3（2026-12-04）

新增手机端 / 远程会话本地 CLI 桥接兜底方案（`rigvon-crm/scripts/rigvon-crm-mcp.mjs`，详见 [连接说明](rigvon-crm/references/connection.md)）。适用于手机 App 远程控制在线电脑但宿主未同步桌面第三方 MCP 工具的场景：在电脑安装零依赖 CLI 并以 `0600` 权限保存现有助手 Token 后，远程会话自动切回本机通过 CLI 调用同一套 `https://crm.rigvon.cn:8443/api/mcp`，不改变 MCP `1.14.3` 契约、权限与审批规则。更新完整 Skill（含 `references/` 与 `scripts/`）即可，已有桌面连接和有效 Token 继续使用。


## 历史版本 Skill v1.20.0 / MCP v1.15.0（2026-12-04）

报价 PDF 与 Excel 支持 `language:"en"`，币种仍为人民币 CNY（RMB），金额与计算不变。固定表头和介绍页使用英文；产品、房间、项目、客户、备注等显示内容由用户手动填写并保存英文，两个导出格式共用，复制报价版本保留。缺少必需英文时停止导出并返回 422，不能用中文或猜测译文交付。

新增 `readQuoteEnglishContent` / `saveQuoteEnglishContent` 操作；通过 `crm_read_operation` 读取原文及 revision，再按正常 prepare → execute 流程保存用户提供的英文。完整操作与示例见报价工作流中的“英文报价与人民币”。更新完整 Skill、刷新 MCP 工具后实际调用 `crm_capabilities` 核对 `1.15.0`。现有 Token 继续使用，手机 CLI 桥接仍保留。

## 当前版本 Skill v1.21.4 / MCP v1.15.0（2026-12-05）

网页报价选择 English 后，会使用设置中配置的 DeepSeek 自动补译空白项并保存，再导出 PDF/Excel；已有英文（包括手填内容）保留。手动调整区默认折叠，可按需修改。仅首次由管理员在「设置 → 报价英文自动翻译」填写 API Key，不能在聊天、MCP 参数或 Skill 配置中提交供应商密钥。金额仍为人民币 CNY，不换算汇率。翻译失败或报价修订冲突时暂停英文导出，保留已有内容供重试。

MCP 保持 1.15.0：读取/保存英文与导出契约不变，仍按 revision、权限和正常 prepare → execute 流程处理；没有新增 DeepSeek 或图片生成工具。Agent 可复用网页已保存的英文；不能声称调用导出链接会自动触发翻译。如需网页自动翻译，引导到报价导出面板；不要要求用户逐项重填已保存英文。

网页图片一键美化可选择豆包或 Gemini，设置页分别保存密钥并设置默认模型。Gemini 可单独配置局域网代理，该代理仅用于服务端发往 Google Gemini API 的请求；CRM 页面、文件下载、DeepSeek、豆包和其他群晖网站保持原连接。原图保留，可撤销。供应商按账户用量计费；连接测试通过不代表已验证生图额度。

更新完整 Skill 即可获得上述指引，MCP 工具版本与有效 Token 不变，无需为本次网页能力重建连接。

三项服务统一位于「AI 能力 → AI 服务 · 图片与翻译」，豆包/Gemini 美化与 DeepSeek 翻译在同一页配置。「设置」页是同一配置的另一个入口，不需要重复填写 Key。

1.21.4 补充：方案各生图入口可切换豆包/Gemini；生成/翻译显示品牌动画与可取消进度。图片取消保留原图，翻译取消保留本页草稿、不自动保存；已提交保存不能取消。完整 Key 不回显，MCP 仍1.15.0。详见完整 Skill。

### 英文导出与墙外背景（1.21.4）

英文 PDF 文件名使用当前报价的完整英文项目名称，加 Budget Schedule 和版本号；Excel 使用中文文件名对应的英文客户名称和报价类型。隐藏客户信息时，文件名也隐藏客户名称。金额仍为人民币。

网页 DeepSeek 自动翻译只补空白：保护原型号、标识与数字，容忍大小写/空格格式差异，最多重试一次失败项。成功译文即使同批其他项失败也会保存；再次点击只翻译剩余空白。缺失 Key、额度/网络问题、权限和并发冲突仍有明确提示，不绕过这些限制。取消保留本页草稿；已有手填内容不覆盖。

方案生图默认豆包，点击美化后再选择模型。生成提示词强制墙外纯白、无投影/光晕，颜色仅限外墙内；输出再做保守的墙外清理。已有图可在检查器点击“清理墙外背景”，不调用供应商 API，生成独立副本并可撤销；边界无法安全识别时保留原图。点位与设备清单不变。Gemini 仍仅单独代理，不充值。

MCP 保持 1.15.0，无新增付费生图/翻译工具。AI 导出的文件名同样跟随保存的英文内容；遇到缺译先读取英文内容并按既有保存流程补齐，不能把未准备好的英文导出当成成功。
