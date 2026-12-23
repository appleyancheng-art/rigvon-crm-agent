# 常用业务映射

所有名称均是 `crm_describe_operation` / `crm_prepare_operation` 的 operation 值，不是单独的 MCP 工具名。只读业务操作通过 crm_read_operation 调用。

| 任务 | 操作 |
|---|---|
| 新客户 / 修改资料 / 跟进 | createCustomerAction / updateCustomerAction / addFollowUpAction |
| 新产品 / 修改产品与图片 | createProductAction / updateProductAction |
| 导入产品 | previewProductImportAction → getProductImportBatch → applyProductImportAction |
| 导入客户 | previewCustomerImportAction → getCustomerImportBatch → applyCustomerImportAction |
| 新报价 / 模板建单 / 复制 | createQuoteFromListAction / createQuoteFromTemplateAction / duplicateQuoteVersionAction |
| 房间、设备 | createQuoteRoomAction / addQuoteItemAction / updateQuoteItemAction / replaceQuoteItemAction |
| 排序 | reorderQuoteRoomsAction / reorderQuoteItemsAction |
| 新结算 / 完整保存 / 局部改单 | createSettlementAction / saveSettlementAction / patchSettlementAction |
| 结算确认 / 状态 | confirmSettlementAction / changeSettlementStatusAction |
| 单笔报销 / 批量 / 进货订单 | createReimbursementAction / createExpenseBatchAction / savePurchaseOrderAction |
| 新方案 / 保存 / 生成报价 | createDesign / saveDesign / createQuoteFromDesign |
| 上传底图 / 保存版本 | uploadDesignAsset / createDesignVersion |
| 合同 | createContractAction / saveContractAction |
| 销售台账 | createHistoricalSaleAction / updateHistoricalSaleAction |
| 售后 / 送货 | createAfterSaleAction / saveAfterSaleAction / saveDeliveryAction |
| 库存入库 | receiveInventoryAction / receiveInventoryBatchAction |
| 业务设置 | updateCompanyProfileAction / updateBudgetRuleAction / saveTemplateEditorAction |

## 报价

配置方法、PDF 盘点、系统分组及保存后的检查见 [报价配置与图纸盘点](quoting.md)。QuoteRoom 是平级分组；空间盘点与报价分组分开处理。已有价格/服务费配置保持不变，金额使用 CRM 计算。

## 新增报销示例

单笔新增、修改、批量录入及进货订单共用三个状态，分别为 `未报销`、`已发送`、`已报销`。资料已提交、仍待报销时选 `已发送`。筛选这类明细时调用 `crm_search`，传入 `{"module":"reimbursements","status":"已发送"}`。总览中的待报销笔数和金额包括未报销与已发送两组。

批量标记时，先读取所选报销记录，调用 `batchReimbursementStatusAction`，在 `form.status` 填写目标状态，`form.records` 传入由记录的 `id` 和原始 `updatedAt` 组成的数组。每批最多 40 条。记录发生变更时，重新读取后再处理。

先搜索同日期、金额、用途的记录排除重复，查看 createReimbursementAction 的描述，然后准备：

```json
{
  "operation":"createReimbursementAction",
  "requestKey":"expense-unique-intent-001",
  "reason":"按用户提供票据登记办公用品费用，未报销",
  "input":{"form":{"name":"办公用品","category":"办公用品","status":"未报销","amount":"120.00","quantity":"1","expenseDate":"2026-11-14","notes":"按用户提供票据登记"}},
  "preconditions":[]
}
```

日期和金额只是格式示例，不可当作用户真实资料写入。

## 修改已有产品

读取 products 模块产品详情取得 version，保留 brand、category、series、model、quoteName、specification、unit、purchasePrice、suggestedSalePrice、defaultDiscount、notes。
准备 updateProductAction，input 为 `{productId,form:{…}}`，只传需修改字段即可，preconditions 为 products 对应 id/version。不传 image 时保持原图；上传字段名以描述为准，不能猜。

## 保存结算

get_record 返回业务详情。items 的快照字段需转成 editor payload 字段：nameSnapshot→name、brandSnapshot→brand、categorySnapshot→category；保留 inventoryItemId、quantity、unitPrice、includeInServiceFee、includeInDiscount、pricingMode、fixedTotal。自定义项目保留 rowKey=id、isCustom 和 purchasePrice。pricingGroups 的 id 映射为 clientId，同时对应行使用 pricingGroupClientId。支付和调整项保留顺序与来源。必须查看 saveSettlementAction 返回的 payloadSchema，不能直接把数据库详情原样塞入 form。

完整保存按提交列表同步明细；现有设备 rowKey=item.id、组合 clientId=group.id、调整项/收款 id 传回时保留持久 ID；未要求删除的行必须保留。新增自定义设备使用唯一 rowKey，并按用户提供资料填写，不能冒充库存设备。

## 方案

createDesign 创建空方案后读取 designs 详情，在 document 基础上修改；保存需要 id、revision、title、customerId、document，并提供 MCP 的 preconditions。服务器拒绝其他项目的底图关联。底图先 uploadDesignAsset，form.file 为附件对象。需要图片视觉分析时读取原始图纸；不要仅靠产品文字编造点位。

- 灯具固定符号：`spot` 实心暖橙射灯、`ceilingLight` 5点黑框格栅（≤5头）、`grilleLarge` 10点黑框格栅（>5头）、`trackLight` 黑框磁吸轨道灯、`wallLight` 壁灯（旧 `linearLight` 自动兼容）、`magneticTrack` 暗石墨纯轨道（不发光）；灯带 path 为纤细连续发光线，窗帘轨为平直端帽轨，产品关联和数量不变。`mounting` 可选 `ceiling/wall/floor`（顶面/立面/底位），只决定安装面标识，不改变计价。非灯光点位可用 `points[].assignedPageId` 归属至指定标准页（含 `audioVideo` 影音娱乐）或自定义页；`document.showProductNames` 缺省为 `false`（隐藏图标下方文字）。
- 分类底图示例：`floors[0].pageBackgrounds = [{"pageId":"ceiling","assetId":"<本方案已上传底图ID>","width":2000,"height":1500,"metersPerPixel":null}]`。仅更新目标条目，保留其他分类。未设置继承楼层；`assetId:""` 表示该分类空白；移除条目恢复楼层底图。基础楼层换图不改已有独立底图。
- 替换/删除独立底图，保留该分类设备的归一化坐标，先按旧图尺寸及比例计算现有 autoLength 数量，再置 autoLength=false、metersPerPixel=null；其他分类不动。恢复继承也先冻结旧长度。分类图按独立宽高和比例计算，重新校准后再启用自动计米。
- 旋转设备使用 `rotation`（0–360度）；线路先按有效图纸 width/height 转像素坐标，围绕路径包围盒中心旋转角度差，再归一化并同步首节点 x/y。保留数量和长度，不将超界节点强行裁到0或1。
- 清空设备：移除全部 points 及引用动作，保留底图和 annotations。清空图纸与设备：另将各层 assetId 置空、pageBackgrounds 清空、metersPerPixel=null，并清空 annotations；保留楼层、房间和场景本身。删除、清空或移除图纸/标注走 MCP 审批，不能以保存方式绕过。
- 网页可对互不重叠的编辑自动合并；MCP 保留 revision 与 preconditions 校验。发生冲突须回读后按原意图合并，只重新提交这次修改，不能把旧全量 document 配新 revision 直接覆盖。

## 文件

quotes、settlements、receipts 支持 pdf/excel；contracts、designs 支持 pdf；reimbursements 支持 pdf/excel，传 recordIds（1–40 条），images 按需开启。当前不支持的模块/格式不要构造 URL。客户端下载大文件应等待 HTTP 完成，不要因稍慢反复生成。


## 日常业务和下载

读取、新增、修改、批量添加、入库和用户指定的状态流转不额外要求人工审批。READY 后直接执行，保留版本校验和原业务规则。只有删除、清空、作废或完整保存遗漏已有明细时进入确认；PENDING 不可自行批准。

导出用 crm_export_link，随后直接下载其完整 url。短时链接无需额外 Token；请读取 [下载连接说明](connection.md)，不要让 Grok 用户再次提供密钥。

## 台账收款、联系人与日期

创建至少提供 orderDate（YYYY-MM-DD）、status（实际选项）、contractAmount；可同时提交 `receipts:[{label:"定金",amount:200,paidAt:"2026-11-22",note:"",sourceRange:"",mergedSource:false}]`。这是格式示例，不能写入真实业务。更新时每个已有收款保留 id，省略 receipts 表示不改，显式空数组表示清空并需审批。日期按北京时间日历日期传入；布尔接受 true/false，兼容 yes/no、Y/N、1/0。不得伪造付款凭证。

`customerCompany` 是公司，`contactPerson` 是客户联系人，`ownerSales`（兼容 customerOwner）才是业务员。不要把联系人填进业务员。公司客户可以没有电话；warnings 会提醒联系方式待补。完工日期用 completionDate，局部修改不需要重传收款。

台账 receipts 是实收来源；结算 `paymentSource=LEDGER` 自动带出台账收款，MANUAL 使用单据 payments。不要把同一笔同时加两次。结算确认可能将台账收款冻结成单据快照，这是既有规则。

## 结算局部修改、审批与内部备注

```json
{"operation":"patchSettlementAction","input":{"settlementId":"当前单据ID","form":{"payload":{"items":[{"rowKey":"当前明细ID","quantity":3}]}}},"requestKey":"独立意图唯一编号","reason":"按用户指令调整一行数量","preconditions":[{"module":"settlements","id":"当前单据ID","version":"读取返回的64位版本"}]}
```

以上为结构示例，ID/version不能照抄。patch 省略行保留；新增设备给新 rowKey 与完整必填值，新增组合给新 clientId；现有调整项/payments 按 id 更新，新行不传 id。删除仍用完整保存并审批。数量和单价改变后用回执 computedTotals，不手算回填总额。

`saveSettlementInternalNoteAction` 最小输入 `{settlementId,form:{internalNote:"内部说明"}}`，上限300字，超限拒绝，不是截断；客户可见备注是 `form.payload.notes`，不能混用。`changeSettlementPendingBillingAction` 接受 `{settlementId,form:{pendingBilling:true}}`；只改待开单标记，不等于确认结算，也不扣库、不改收款来源。

prepare 的 changes、approvalReasons 和 stockPreview 描述具体改动与库存预警；确认后 nextAction=execute 才执行。废弃请求使用 crm_cancel_operation，只能撤回自己尚未执行的操作。已成功不能撤回，不用反向写入冒充撤回。

## 价格、库存与多分组

`addQuoteItemAction` 是单件；同一组批量用 addQuoteItemsBatchAction（100行），跨组用 addQuoteItemsToGroupsAction 的 `input:{quoteId,groups:[{roomId,items:[{productId,quantity}]}]}`，最多300行，统一原子提交。整理现有分组仍使用 applyQuoteGroupingAction。

产品库查无物料时查询 inventory；库存 ID 不能冒充 productId。使用 createProductFromInventoryAction（itemId、model、unit，缺失价格必须明确提供）生成报价产品，随后使用返回的产品 ID；此操作不改变库存。同品牌型号已存在会明确拒绝重复建档。

`crm_find_catalog_matches` 按 q、brand、series 查候选，返回型号、单位、规格及当前价格；仅相似不能当可替换。对账先指定原报价 ID/版本作为基线，比较其历史快照；缺型号或单位标为不可比，单价差与总额差分开，禁止自动把 Z1 当 Z3。库存 retailPrice=null 是缺价，不能直接拿进价或其他颜色售价填充。服务费默认偏好沿用适用报价模板（模板 serviceFeeRate 为比例），用户明确后可改模板；不全局改现有单据或推定全店25%。

## 产品图片与类别

新增/更新产品支持 `form.imageUrl` 公开 HTTP(S) JPG/PNG/WebP 图片直链，服务端下载、校验并转存。不接受网页链接、登录态图片、内网地址，最多3MB；下载失败不报成功。不传图片保留原图。替换图片属于修改；removeImage=true 删除图片需审批。本地文件仍可传 image 文件对象，但客户端参数较小时先取得允许公开下载的直链，不要把用户私有图片擅自公开上传。

手动 category 保留用户填写值（例如安装配件、门禁系统），不会套用批量导入的旧分类归一化规则。规格常见错字只提示不擅改型号；发布前核对官方资料与实际产品。

## 统计、传输和能力边界

搜索命中依据 total/items 与 statistics.matched；statistics.global 是可用的全库统计，没有计算的金额为 null。原生 summary 保留兼容，各字段统计范围看 statisticsScope。金额和库存预警均基于查询时数据；扣库时还会重新校验。

`crm_export_link` 的绝对 HTTPS 链接最多15分钟，保持完整 ticket，无需 Token。TLS EOF/短暂连接失败可在原链接有效期内有限重试；过期重新取链接。不要绕过证书验证。客户端 toolName 变空、tool_call_replaced、connector not available 若未到服务器，CRM 无法修复客户端；缩小参数、串行调用并报告实际失败环节。服务器会对超限请求返回413、字段错误给出定位。

多 Bot 共用一条连接就是共用同一个授权身份，不是人员隔离。不同人员用各自账号/助手；不要为排错复制、重置或扩展权限。Numbers 附件先按其正式解析器提取，避免逐包扫描猜值。

## 收据

使用 receipts 模块与 [收据管理](receipts.md)；先查实收来源，再开具或独立开具。不要将收据操作误当作新增收款。

## 项目核算明细保存（MCP v1.7.1）

先 `crm_get_record({module:"installation-fees",id})` 取得当前 version、items 和 commissions；人员由 `crm_search({module:"people"})` 查询。推荐局部修改：

```json
{
  "operation": "saveInstallationCalculationAction",
  "input": {
    "id": "<核算单ID>",
    "form": {"payload": {
      "items": [{"id": "<灯带明细ID>", "quantity": 80}],
      "commissions": [{"id": "<方案设计明细ID>", "rate": 0.02, "assigneeId": "<人员ID>"}]
    }}
  },
  "preconditions": [{"module": "installation-fees", "id": "<核算单ID>", "version": "<回读version>"}],
  "requestKey": "<本次意图唯一值>",
  "reason": "按用户要求修正灯带数量与方案设计提成归属"
}
```

明细可用持久 id，也可用 `items[].productType` / `commissions[].role` 或原 sortOrder；标识同时提供时必须一致，重排数组不改变匹配。无标识时必须按系统标准顺序完整提交 8 项品类或 7 项角色，局部无标识行拒绝。品类与角色以详情为准；不要把 `installationFee`、`grossProfit`、`commissionTotal` 等计算结果当作输入。

quantity 非负，最多三位小数。嵌套 rate 为 0~1 比例，最多六位小数；5% 传 0.05。`unit`、`unitPrice`、`sortOrder` 可回传原值，不能改变固定规则。省略行和字段保留；空数组不代表清空。不要同时提供 payload 和其他 form 字段，也不要混用嵌套数组与网页索引字段。兼容网页 `quantity-0`、`rate-0` 等字段，但 `rate-0=5` 表示 5%，建议 Agent 统一使用嵌套契约。

手填提成传 `isManualAmount:true,amount:500`，恢复自动计算传 `isManualAmount:false` 并省略 amount。选择系统人员使用有效 assigneeId，姓名以系统记录为准；非系统人员传 `assigneeId:null,assigneeName:"姓名"`；清空归属两者显式传 null。未提交的手填金额和负责人保持原值。关联核算单的名称及客户来自台账，不能借保存修改关联模式。

READY 后 execute，再 get_record 核对每条改动及 computedTotals。服务端逐项验证数量、提成、人员及金额；回读不一致时整个事务回滚并返回错误，不会 SUCCEEDED。自动金额按原有规则计算、逐行四舍五入后汇总。已确认并带日期的提成进入原有月度汇总。旧版错误操作已经 SUCCEEDED 时，重复 execute 只返回旧结果；应核实用户原意图和最新数据，以新 requestKey 提交纠正修改，不重建整单。

## 已有送货单更新（MCP v1.7.1）

先读取 `deliveries` 详情，再 prepare：

```json
{
  "operation": "saveDeliveryAction",
  "input": {"id": "<送货单ID>", "form": {"deliveryDate": "2026-11-21"}},
  "preconditions": [{"module": "deliveries", "id": "<送货单ID>", "version": "<回读version>"}],
  "requestKey": "<本次意图唯一值>",
  "reason": "按用户要求更正送货日期"
}
```

更新时省略 title、assigneeId、status、notes、reviewNote 会保留原值。preconditions.version 是记录哈希；form.updatedAt 是业务保存使用的时间戳，两者不能混用。服务器从已验证的快照自动填入 updatedAt，客户端可省略；如显式传入，必须和详情的 updatedAt 完全一致。prepare 后他人修改会使 execute 拒绝，重新读取后合并，不能绕过校验。新建时 id=null，仍按 schema 提供 title、deliveryDate、assigneeId、status、notes、reviewNote。保存后回读日期及未修改字段。

灯具点位固定图标：`spot` 圆形射灯、`ceilingLight` 方形格栅灯、`linearLight` 长方形明装灯、`trackLight` 细条轨道灯。`magneticTrack` 为磁吸轨道线路，layer=`light`，path 至少两个节点；缩放和旋转同步更新 path 与 x/y。米制产品校准后计米，按根/件销售的轨道沿用手工数量。磁吸轨道电源、驱动和连接件不是轨道线路。

### 机柜、配套设备与他方供货（1.12.0）

网页方案编辑器采用图纸缩略图导航：左侧切换楼层和分类图纸，桌面顶部集中绘图与编辑工具，右侧独立属性栏；手机和平板使用右侧工具列和绘图弹层，缩放与复位可直接点击。保存时自动合并不冲突的页面修改；同一字段冲突时由用户选择保留哪一方。MCP 仍须读取最新 revision 后保存，不绕过版本校验。

- `points[].placement` 缺省 `plan`，表示图纸点位；`cabinet` 是柜内设备，`accessory` 是配套设备。这两类保留在 document.points 中作为单一数据源，不另建重复报价项，画布和图例不显示。
- 机柜点位为 `symbol: "rack", layer: "equipment"`。机柜模型可不绑定产品，此时本体不报价；绑定机柜产品才计入机柜本体价格。
- 柜内设备必须 `parentPointId` 指向同一楼层的机柜点位。配套设备可关联同层灯带/轨道等点位。两类清单设备需要 product、手工 quantity、layer=`equipment`、symbol=`equipment`、path=[]、autoLength=false，不使用 pendingScale。数量不自动猜测。
- `supplyMode` 缺省 `ours`。仅当用户说明不由我方供货时，将指定点位设为 `external`；仍显示点位及“他方供货”图例，不计入设备预算、导出报价与新建报价。此字段只影响本方案指定设备，不修改产品库、其他方案、安装面颜色或关联电源的供货范围。
- 例如他方柜体灯带设 external，与它关联的我方驱动、电源以 accessory、parentPointId=灯带点位id、supplyMode=ours 单独录入。柜内模块同理只算一次，不在图纸上重复摆放。
- 删除机柜/关联点位时，保留的柜内/配套设备清除 parentPointId，并转为 accessory；不偷偷删掉其报价明细。整方案清空时，图纸点位、柜内及配套设备一并清空，并移除场景引用，仍需 CRM 确认。


## 方案直接编辑（Skill 1.13.0 / MCP 1.9.0）

- `document.points[].iconScale` 可选，0.25–4，缺省 1。图标放大至 150% 写 `1.5`；普通产品、机柜和灯具均适用，线路仅改变线宽和光晕。画布和 PDF 使用同一倍率，不改变产品数量、路径或报价。完整保存必须保留未修改点位的倍率。
- 延长灯带/轨道时固定另一端，更新 `path` 及 `x/y=path[0]`；物理长度变化才重算计米。`iconScale` 不得代替线路长度。
- 图纸与安装位置独立于控制方式。切换灯带施工类别时清除旧安装面覆盖或同步正确的 `mounting`，保留 `lightingControl`。
- 文字再编辑保留 annotation 的 `id`、`floorId`、`pageId`、`kind`、`nodes`，只修改 `text`，不重复新增。
- 网页在当前标签页打开方案。按住鼠标中键平移；选择工具后弹出对应产品，灯带和轨道可先选直线/圆弧/整圆/折线。显式选择产品会启用其图纸类别。设备双击换型，文字双击编辑，旋转手柄可直接拖动；吸附可在图纸设置关闭或按 Command/Ctrl 临时跳过。iPhone 同桌面使用横向可滑动长条工具栏。

更新已有方案前读取最新 revision/version 和完整 document。保存使用 crm_prepare_operation → crm_execute_operation，回读确认 `iconScale`；大小调整不应改变 bill of materials。现有 Token 继续使用，刷新工具并 describe(saveDesign) 验证新字段。

## 分类图纸与 Keynote 操作（Skill 1.14.0 / MCP 1.9.1）

- 楼层总图页已取消。保留 `floors[].assetId` 作为各分类共用的默认底图，`pageBackgrounds` 可独立替换或移除当前分类底图。不要删除旧楼层、设备、共享标注或原始附件来模拟取消总图。
- `hiddenPageIds` 只控制本层分类图纸与图例显示。PDF 仅输出勾选且存在底图、点位或标注的分类图，不插入楼层总图。隐藏设备仍按原供货范围进入清单和报价。存量 `annotations[].pageId=":all"` 继续作为共享标注。
- PDF 导入改进嵌套 CAD 外框与标题栏识别；用户应在确认导入前复核裁剪预览，可恢复整页或手动调整。慢网底图会显示加载状态，短暂失败重试，最终失败可点重新加载；不能把失败提示当作新图纸保存。
- Mac：Command 拖控制点旋转，Shift 按45°步进；Option+Command 围绕对侧控制点旋转。普通拖控制点等比例缩放，默认固定对侧；Option 改为中心缩放。Option 拖设备复制，Command+D 原位偏移复制，方向键微移1像素、Shift+方向键10像素。
- 缩放：Command+Shift+＞/＜，Command+0 实际大小，Option+Command+0 适合窗口，Shift+Command+0 适合所选点位，Option+Shift+Command+0 适合全部内容。仍支持普通鼠标滚轮缩放、中键按住拖动画布。Command/Ctrl 拖设备临时跳过吸附；Shift 拖动约束方向。
- iPhone/iPad：双指开合缩放、双指滑动画布；先选中点位，再在该点位上双指扭转旋转，可松开一指继续调整。连接键盘时沿用 Command 快捷键。网页无法接管的浏览器保留键可使用相应工具按钮；文字输入时不执行画布快捷键。
- 保存字段及 Token、权限不变。已有 Agent 发送复制更新指令更新 Skill，刷新工具并实际调用 `crm_capabilities`，确认版本1.9.1。


## 客户定稿、归档与合同附件（Skill 1.15.0 / MCP 1.10.0）

只有用户明确选定版本时才定稿，不能把最新一版或金额最高的一版当作定稿。`crm_get_record(customers,id)` 返回 `finalQuoteId`、`finalDesignId`、`finalizedAt` 和 `proposalOptions`。允许同时选一份报价和一份方案，也允许只选其中一种；其他未删除报价和方案都会分别归档，不删除、不改变报价业务状态。

先 describe `finalizeCustomerProposalsAction`，再 prepare / execute：
```json
{"operation":"finalizeCustomerProposalsAction","input":{"customerId":"<客户ID>","form":{"quoteId":"<报价ID或null>","designId":null,"expectedUpdatedAt":"<客户详情updatedAt>"}},"preconditions":[{"module":"customers","id":"<客户ID>","version":"<最新version>"}],"requestKey":"<新的定稿意图键>","reason":"按用户选择定稿并归档其他版本"}
```
`quoteId` 和 `designId` 至少一个非空；字段空值用 JSON null，不传文字“null”。prepare 会展示选定版本与归档对象，execute 原子保存；随后回读客户以及归档列表。`crm_search` 的 quotes/designs 默认只列未归档，`view:"archived"` 列归档，`view:"deleted"` 列回收站；可增加 `customerId`。移回目录用 `unarchiveQuoteAction` / `unarchiveDesignAction`，顶层参数 `id`，提供对应记录 preconditions。恢复不会自动定稿。

合同 `saveContractAction` 使用完整 `form.payload`。`partyType:"PERSONAL"` 为个人合同，甲方使用 `partyAName`；`ENTERPRISE` 为企业合同，甲方使用必填 `partyACompany`，`partyAName` 为联系人，`partyAIdNumber` 为统一社会信用代码。旧客户端省略新增字段会保留已有设置。

`includeAttachments:false` 仅导出竖版合同。`true` 时必须关联客户，并选 `attachmentQuoteId` 和/或 `attachmentDesignId`，来源必须属于该客户。优先采用用户确认的定稿 ID，也可按明确指示选择其他版本。保存成功后固定当时 PDF 快照；源报价/方案之后修改或归档，不会改动已存附件。需要更新附件时重新保存合同。`crm_export_link` 导出一份 PDF，顺序为横版合同、报价、方案，所有部分均横版。导出不包含内部成本和备注；附件保存失败时整单失败，不报告成功。

网页方案操作补充：Option 拖动复制，Option 拖边缘中心缩放；复制/粘贴格式只传递 iconScale，线路不改变长度或数量。可多选粘贴，或应用到本图同款（跳过锁定项）。⌥⌘C/V 沿用 Keynote；Safari 可能优先打开控制台，可用格式按钮或 ⌥⇧C/V。Agent 批量修改尺寸仍需保留完整 document 的其余内容与最新 revision，不更改设备型号、安装面颜色、供货范围或报价数量。


## 合同附带报价的显示选项（Skill 1.17.0 / MCP 1.12.0）

客户定稿入口位于客户详情。合同编辑勾选“附带报价／方案”后，选择报价并逐项勾选导出内容。调用 saveContractAction，在完整 form.payload 中增加以下对象，其余合同字段保留最新详情并提供 preconditions：

```json
{"attachmentQuoteExportOptions":{"showUnitPrice":false,"showOriginalPrice":false,"showFinalTotal":true,"showItemSubtotal":false,"showRoomSubtotal":true,"showDiscount":false,"showFeeBreakdown":false,"showBrand":false,"showProductIntroduction":true,"showCustomer":true,"showCompany":true}}
```

此例只显示折后总额及房间小计，不显示单价、原价、设备合价和费用拆分。所有选项独立，缺省新合同默认 true；旧客户端省略对象或部分字段保留已有选择。旧 onlyFinalTotal:true 保存时展开为独立字段；以后可单独重新开启任一字段。未知字段或字符串布尔值会被拒绝。

保存成功后回读 attachmentQuoteExportOptions 与 attachments，核对已生成快照。合同导出使用保存时的附件，源报价变更不会自动改动；需要更新内容或选项时重新保存合同再导出。选项只控制报价附件，不控制合同正文的应付款。

单独合同竖版，合并附件时横版，两者字体、黑金配色、封面图片保持一致。企业合同采用系统已配置的公司注册地址、纳税人识别号、公司账户和开户行；个人合同使用原个人收款资料。切换类型后保存并回读，核对导出中的双方名称与收款账户。

Option 拖拽时保留原点位，副本预览随鼠标移动；松手仅新增一个副本，撤销/取消不会删除原点位。只改变编辑交互，方案保存 schema 不变。

## 合同系统保修年限（Skill 1.18.0 / MCP 1.13.0）

合同新增可编辑的 KNX 系统保修年限 systemWarrantyYears，1–99 整年，默认 5 年；保存后竖版及横版 PDF 同步使用该值。硬件设备的保修期限及范围按对应生产厂商政策执行；不再承诺所有硬件免费更换固定年限。旧客户端省略该字段时保留已有值。

1. 调用 crm_get_record(module="contracts", id)，读取最新 data 和 version。
2. 保留完整合同内容，将 `form.payload.systemWarrantyYears` 设为用户要求的整数，例如 `8`。不得传字符串、空值或小数。不要用 additionalTerms 覆盖系统保修条款。
3. 调用 crm_prepare_operation(operation="saveContractAction")，携带该合同最新 preconditions，再执行 operationId。存档合同须先按业务流程恢复草稿。
4. 回读合同确认 systemWarrantyYears=8，通过 crm_export_link(module="contracts", id) 导出：单独竖版与附带方案/报价的横版均写“KNX 系统由乙方提供 8 年保修服务”。硬件保修范围和年限始终按对应厂家政策。已下载 PDF 不会被追溯修改，必须重新导出。

## 合同付款期数与 Word（Skill 1.19.0 / MCP 1.14.0）

1. `crm_get_record(module="contracts", id)` 取得当前字段与版本，完整保留其余合同字段。
2. 在 `saveContractAction.form.payload` 中设置 `paymentInstallments:3`、`thirdPaymentDays:3`（可改 0–365 整数）。三笔金额自动按项目金额 50%/40%/10% 计算，时间依次为签约当天、设备进场安装前、调试完成后指定工作日内；不是交付后。新合同默认两笔；旧客户端省略新增字段保留原值。
3. 携带最新 `preconditions`，prepare → execute → 回读 `paymentInstallments`、`thirdPaymentDays`、三笔金额。`thirdPaymentAmount` 只读；不要写入。三笔时手填 first/second 金额不采用。
4. `crm_export_link` 输入 `{"module":"contracts","id":"实际合同ID","format":"docx"}`，直接下载返回 URL。只有合同支持 docx，内容为可编辑竖版合同正文；报价/方案附件只随 PDF 合并。
5. PDF/Word 项目金额均注明“（具体明细见报价单）”，并写明配置可按项目需求调整、最终按实际使用产品数量结算。尾款期限、系统保修与企业资料均从已保存合同读取。

合同附带报价如不需前面的系统介绍页，在完整 payload 中传 `attachmentQuoteExportOptions:{showSystemIntroduction:false}`，其他未传选项保留。保存时重建报价快照；导出合同不能用 URL 临时覆盖快照设置。文件导出后在 CRM 改动，须重新保存并重新下载。

## 报价 PDF 优惠集中展示（Skill 1.19.1 / MCP 1.14.1）

PDF 设备明细下方不再显示“标价”或逐项折扣，包括默认的 100%。`showOriginalPrice` 仅控制费用总览的产品标价合计与整单折扣前设备金额；两者相同时只列一次。`showDiscount` 仅在“每一份投入。清清楚楚。”费用总览列出实际设备优惠合计和整单折扣；没有实际优惠则不显示对应行。设备优惠合计为产品标价合计减去设备销售金额，按 CRM 已保存金额及逐项分币舍入计算，包含直接调整销售单价产生的优惠，不把各项折扣百分比相加。整单折扣另外按整单规则列出。计算结果、销售单价、设备合价与房间小计的独立开关不变。

Excel 保留原有产品标价及折扣列。合同报价附件使用相同 PDF 规则，但合同下载读取已保存的附件快照；已有合同需按用户意图重新保存后更新附件，不能为验证而自动重存业务合同。已有 Token 继续使用，更新完整 Skill 并刷新工具；`crm_capabilities` 应返回 `1.14.1`。

## 核算单新建与保存（Skill 1.19.3 / MCP 1.14.3，取代旧的笼统 save 指引）

`saveInstallationCalculationAction` 只保存已有核算单。`id:""`、`null` 或省略均拒绝，返回 `issues[].path="id"` 和新建入口指引；不要通过更换品类、角色或金额类型反复尝试新建。

1. 新建前搜索 `installation-fees`，确认没有已经成功创建的同项目单据；关联台账时先取得真实 `historicalSaleId`。describe `createInstallationCalculationAction` 和 `saveInstallationCalculationAction`，读取 `standardItems`、`standardCommissions`，不要猜品类标识或角色。
2. **关联台账**：prepare `createInstallationCalculationAction`，input 为 `{"form":{"mode":"linked","historicalSaleId":"<销售台账ID>"}}`。表头从台账读取；已有关联核算时返回已有地址，不重复创建。不能给此新建操作传核算单 id。
3. **临时核算**：prepare 新建操作，示例 input：

```json
{"form":{"mode":"temporary","projectNameSnapshot":"项目核算示例","customerNameSnapshot":"示例客户","calculationDate":"2026-11-30","contractAmount":"20000","hardwareCost":"7933.2","rebate":"0","notes":""}}
```

日期采用用户给定的核算日期；示例日期不能照搬。新建不传 items/commissions/status。execute 成功会自动生成 8 个标准品类（初始数量 0）和 7 个标准角色；从 `result.records` 找 module 为 `installation-fees` 的 ID，若返回已有单据地址则取该地址中的真实 ID，然后回读确认，不自行构造 ID。

4. `crm_get_record(module="installation-fees",id)` 取得最新 version，prepare `saveInstallationCalculationAction`：

```json
{
  "operation":"saveInstallationCalculationAction",
  "input":{"id":"<核算单ID>","form":{"payload":{
    "items":[
      {"productType":"射灯","quantity":40},
      {"productType":"灯带","quantity":16.7},
      {"productType":"轨道","quantity":18.4},
      {"productType":"开关","quantity":7},
      {"productType":"浴霸","quantity":0},
      {"productType":"网络设备","quantity":4},
      {"productType":"监控设备","quantity":0},
      {"productType":"传感器","quantity":4}
    ]
  }}},
  "preconditions":[{"module":"installation-fees","id":"<核算单ID>","version":"<最新version>"}],
  "requestKey":"<本次保存唯一键>",
  "reason":"按用户确认的品类数量保存核算"
}
```

5. READY 后 execute，再回读每项数量和 computedTotals。上述金额、无返点及默认提成下，安装费 984.50 元、毛利 11,082.30 元、按各角色分别舍入到分的提成合计 2,216.47 元。不能把台账中手填的“安装预估 985”当作核算公式结果。新建和保存是两次操作；第二步失败时保留新建 ID，修正后更新同一单，不重复新建。CONFIRMED 须按用户意图显式设置。

标准顺序：射灯、灯带、轨道、开关、浴霸、网络设备、监控设备、传感器；角色为项目来源、展厅接待、商务洽谈、方案设计、图纸深化、施工对接、安装调试售后。优先使用 describe 返回的当前规则。局部保存按 id/productType/role/sortOrder 匹配，空数组保留；quantity 可传数字或数字字符串、最多 3 位小数，rate 为 0–1 比例。未知或重复品类／角色、固定单价不一致会返回具体 path 与期望值；若是已有单据本身缺少标准明细，停止覆盖并反馈，不自动补造历史数据。


## 方案美化与控制点位显示（Skill 1.21.3）

- 网页每次点击“一键美化”先选择豆包或Gemini，默认豆包；确认前不会请求生成，关闭选择或取消不会替换原图。Gemini须有独立API生图额度，会员身份不能直接当作API可用依据；目前不充值。导入、画布与检查器共用该流程。
- 提示词要求移除尺寸框、尺寸数字和尺寸线，保留建筑、房间名称、指北针与原比例；纯白外底与墙内填充约束继续保留。旧已生成图片不会自动重绘。
- 底图移动/缩放的可见范围为图纸安全区，保留右侧本页设备清单；画布、缩略图与PDF采用相同边界。用户主动设置的四边裁切仍然生效。
- 智能面板品类优先识别为控制面板。旧版把这类控制器记为equipment时，默认图纸按产品类别兼容显示到控制面板；不修改点位ID、坐标、数量、产品或价格。不覆盖自定义图纸、柜内/配套设备、UPS电源或驱动。Agent读取旧layer时不要以为点位被删除，也不要重复建点。
- MCP 1.15.0参数与权限未变；read/export/save仍按现有完整document和revision流程。此次不新增自动付费生图工具。

## 翻译与文件名、墙外清理（Skill 1.21.4）

- 网页自动翻译保护技术标识，只补空白。成功项单独保留并自动保存，失败项最多自动修复一次；重试只处理剩余空白。权限/并发校验、真实 Key/额度问题继续拦截，不能关闭安全校验来强行导出。
- 英文 PDF：保存的英文项目名-Budget Schedule-V版本.pdf；英文 Excel：保存的英文客户名-相应英文报价类型-V版本.xlsx。隐藏客户信息时文件名使用通用名称，不泄露客户。
- 生图提示词禁止墙外投影/颜色溢出，清理结果保留原图。已有底图检查器“清理墙外背景”不调用模型，产生新图片，可撤销后保存。未知边界保守保留，不承诺任意图片自动识别。
- MCP 工具、参数、权限与版本1.15.0不变；不新增供应商调用工具，不更改价格和方案点位。


## 方案设计工作区（Skill 1.21.5）

方案设计统一为“图纸设计／设备清单／方案编排”，采用现有 Rigvon 视觉。图纸与产品从左栏或手机底栏进入；选择、灯光与轨道、标注与底图分组保留原能力。右侧“属性”处理本页与所选对象，“方案设置”处理全方案。大外框/字段来源规则不变。

- AI 美化仍默认豆包并在开始前选择模型；图纸美化及墙外清理完成后先对比，点击“应用到原图纸”才替换底图。保留原图、取消晚回写、撤销和切页目标校验；生成完成不能报告为已应用。导入流程仍在确认导入时应用预览图。
- 页面内返回链接会等待保存；保存失败留在编辑器，可重试或导出方案数据。JSON 数据备份不包含底图，不等于灾备包。手机也显示保存状态。
- 设备清单的整方案／本楼层／本页筛选只影响查看。报价始终使用整方案我方供货；他方供货不计价，柜内及配套设备保留；未绑定和待校准可定位处理。查看范围不是新的 MCP 报价参数。
- 手机默认聚焦图纸，可切“适合整页”或“缩放到所选”；图纸比例、点位坐标及 PDF 工程标识不变。画布常态以短编号显示点位，选择后查看完整名称。
- 预览与下载独立，仍先保存再导出；版本下载保持对应快照。仅网页流程变化，MCP 1.15.0 的操作、参数、权限及审批不变，不新增生图工具。更新完整 Skill 即可，现有 Token 和工具连接继续使用。


## 图纸预览、灯光遮罩与设备照片（Skill 1.21.6）

- 列表以紧凑16:9窗口展示每个方案按用户排序的首个未隐藏、未跳过页面，包含标题、底图与页面内容，不拉伸底图。
- 图纸页使用无色白底，取消单页背景颜色入口；原有颜色数据保留，编排页主题和对象颜色仍可编辑。
- 解锁底图位于右侧“属性 → 底图锁定与裁切”，也可使用底部“底图工具”。顶部“一键美化”位于工具栏最右侧。
- 灯光整页暗化遮罩覆盖整张图纸及底图，标题、设备名称与点位文字显示白色；灯效与可拖动点位位于遮罩之上。缩略图和PDF同步，切换遮罩不改原文字颜色。
- 本页设备清单使用放大的产品库实物照片，不加标记背景框，名称在照片下方完整换行；灯具在清单显示实物图，画布仍用灯具符号。超出单页容量的设备提示查看完整清单，不改变数量或预算。
- MCP1.15.0工具、参数、权限及document/revision保存契约未变，不新增DWG导出或OpenAI接口；CAD与统一AI仅处于方案讨论。

## 结算保存预检与 ID 规则（Skill 1.21.7 / MCP 1.15.1）

- **主键冲突预检**：`items[].rowKey`、`pricingGroups[].clientId`、`adjustments[].id`、`payments[].id` 为全局主键。更新当前结算单已有行时原样回传对应 `id`；**新增库存设备请省略 `rowKey`**（由服务端生成 UUID），新增自定义设备与组合必须传全局唯一 ID（如 UUID 或带当前结算单前缀），禁止使用 `row-01` 等通用短标识以免与其他结算单撞键。`crm_prepare_operation` 会提前拦截单内重复或跨单据占用的标识并指出具体冲突键，不再等到 `execute` 才失败。
- **新增费用/收款不撞位**：新增 `adjustments` 或 `payments` 直接省略 `id` 即可；即使插在已有带 `id` 的行之前，服务端也不会误复用后续行的旧 `id`，不会触发“费用标识重复”或“收款标识重复”。
- **保持 `LEDGER` 同步**：已关联销售台账且 `paymentSource="LEDGER"` 的结算单支持直接新增/修改库存与自定义设备，无需切换为 `MANUAL`。若主动切换为 `MANUAL`，`prepare` 会返回警告提醒台账实收同步将解除。
- **审批后落库**：需要人工确认的操作在管理员于 CRM 审批通过（`state="APPROVED"`、`nextAction="execute"`）后，仍需由 Agent 再次调用 `crm_execute_operation` 完成写库，随后 `crm_get_record` 核对 `computedTotals`（服务端逐项整数元四舍五入）。
- **版本核对**：更新完整 Skill 并刷新 MCP 工具后调用 `crm_capabilities`，确认 `version` 为 `1.15.1`；有效 Token、权限与审批边界不变。

## 方案图纸符号、跨页归属与文字默认关闭（Skill 1.21.8 / MCP 1.15.1）

- **点位归属字段**：`points[].assignedPageId`（可选）指定非灯光点位所属页面 ID（支持 `panels`、`audioVideo` 及自定义页），优先级高于默认品类路由，且不改变 BOM 与报价数量。
- **默认隐藏图标下方文字**：`document.showProductNames` 缺省 `false`，仅设为 `true` 时在画布与导出 PDF 的图标下方绘制编号/产品名称。
- **保留 AI 底图字段**：完整保存方案时保留楼层与分类底图的 `originalAssetId` / `beautifiedAssetId` 及对应尺寸，便于用户在原图与上次美化图之间免重算切回。MCP 保持 `1.15.1`，无需更换 Token。

## 灯具与灯带配色和光晕（2026-12-12，Skill 1.21.13 / MCP 1.15.6）

- 十种点位图标使用同色灯芯和柔光。智能灯具与灯带用暖金，非智能用雾蓝。安装位置由图纸和字段区分，磁吸轨道本体不发光。
- 俯视小吊灯用 `symbol=pendantSmall`，大吊灯用 `symbol=pendantLarge`。六个外围灯头仍计一个点位。灯带 `stripGlowSide` 只写 `left`（默认，闭合向内）或 `right`（翻转），旧值 `both` 按 `left` 显示。
- 用 point 的 `lightingControl` 判断控制方式，缺省为 `smart`。非智能用 `nonSmart`，例如低位非智能灯带保留 `layer=stripLow` 和 `lightingControl=nonSmart`。保持原有走线、长度与驱动规则，不凭截图颜色改配套或报价。仅改显示时无需重新保存旧方案。
- 在「方案设置 → 光晕大小」或灯光图纸空白处的「属性」调整全方案。灯带 `document.stripGlowScale` 默认为 0.5，灯具 `document.fixtureGlowScale` 默认为 1。新旧方案缺省规则相同。1 对应原光晕范围。0 只关闭光晕。画布、预览和 PDF 使用相同倍率。
- 单选灯带或灯具时，属性中的调整仅作用于当前对象。用 `saveDesign` 保存最新完整文档，三个倍率均为 0 至 2 的数值。例如全方案灯带 35% 写 `stripGlowScale: 0.35`，单段 70% 写对应点位 `glowScale: 0.7`。移除该点的 `glowScale` 恢复跟随方案。全局恢复默认保留单独设置。不得用 `iconScale`、透明度或改动路径代替。保存后回读核对。
- 更新完整 Skill 并刷新工具，使用 `crm_capabilities` 核对当前版本，已有有效连接继续使用。

## 方案阶段存档与分类出图（Skill 1.21.11 / MCP 1.15.4，2026-12-12）

- `createDesignVersion` 使用最新已保存的 `id`、`revision` 和 `label`。同一修订只保存一份快照，不同名称追加阶段标签，同名重试不重复记录。名称去除首尾空格后限 1 至 80 个字符，每份快照最多 50 个名称。过期修订须回读后再决定是否保留。
- 例如先存「客户确认版」，内容未变又存「施工交底版」，会得到同一快照 ID。用 `crm_read_operation` 执行 `listDesignVersions`，传 `{"id":"方案ID"}`，按修订核对 `stages` 内两个名称和记录时间。`label` 保留首个名称，`outcome` 的 created、added、existing 分别表示新快照、追加标签和同名已存在。标签共用同一份 PDF。
- 本页我方预算包含本页配套。跨页共用驱动可在多个关联页出现，整案按去重清单或报价核对，不直接累加各页金额。明确指定页面的独立配套可单独出分类图，仍遵守隐藏、跳过和章节选择。多人编辑后核对房间顺序与名称。

## 方案设计计量与交付（Skill 1.21.10 / MCP 1.15.3，2026-12-12）

- `saveDesign` 前读取最新修订，保留原图、美化图、独立底图、房间围栏、未改动字段与计量规则。修改后回读文档，导出前核对底图可用性。
- 每个共用驱动的 `linkedPointIds` 最多关联同层 100 个不同灯位。仅对共用驱动使用 `sharedDriverRule`。按比例时设置 `{"mode":"ratio","lampsPerDriver":4}`，每台带灯数为 1 至 50 的整数，`quantity` 等于关联灯数除以每台带灯数并向上取整。固定数量用 `{"mode":"fixed"}`。删灯同时更新关联与数量，最后一灯删除时明确保留为独立配套或移除驱动，遵守删除审批规则。
- 米制线路重绑须保留 `autoLength`、`pendingScale` 与 `manualLengthConfirmed`。仅在确认手工量后标记手工确认。未知 CAD 单位先校准，不能猜测尺寸。窗帘轨道配套保留 `pairedCurtainTrack`，限米、延米或 m 计价的窗帘轨道，长度为 0.1 至 100 米。换图后自动线路须按新图重新校准，保留待校准标记直到校准或确认手工量。
- `createQuoteFromDesign` 使用已保存修订。先检查线路待校准、配套轨道品类及单位，修正后重新保存并核对报价明细。

## V6 方案 PDF（2026-12-18，Skill 1.21.15 / MCP 1.15.8）

- 调用 `crm_export_link` 时传 `{"module":"designs","id":"<方案ID>","format":"pdf"}`。独立报价单仍走 quotes。无需为导出创建报价或修改方案。
- 默认顺序为服务流程、系统介绍、产品选型、方案设计、预算清单，对应 `document.sections` 的 `["service","overview","selection","plans","equipment"]`。只在用户要求调整时用 saveDesign 修改章节并设 `customSectionOrder: true`，保留完整方案和用户编排。旧版默认编排自动适配，空章节跳过。
- 选型按方案实际供货的设备和配套汇总，同款跨房间合并。缺图时显示文字和数量。图纸沿用原有画布、顺序和跳页规则，隐藏图纸不减设备用量。预算使用可读且匹配的同修订关联报价，未关联或存档时使用方案选型快照及适用的服务费。只需要选型不展示价格时可移除预算清单，并检查图纸本身有无价格。
- 系统介绍 `overview` 保留通用内容。`document.sceneGallery` 缺省或 `mode` 为 `hidden` 时跳过住宅场景图。`custom` 按 `slides` 顺序每张一页，空列表直接跳过。仅在明确选用模板时设 `template`，12 页都会标注“场景示例”。移除系统介绍会同时跳过这些图片。历史 `scenes` 表达面板动作，保持不变。
- 本户图片在「方案编排 → 场景图片」中添加。Agent 先用 `uploadDesignAsset` 上传用户提供的图片到当前方案，取得该方案的素材 ID，再用 `saveDesign` 按当前修订完整保存。例如 `"sceneGallery":{"mode":"custom","slides":[{"assetId":"<本方案素材ID>","title":"客厅观影","description":"合上窗帘，保留过道照明。"}]}`。最多 12 张，名称限 40 字，说明限 180 字，两项都可填空字符串。不要引用其他方案的图片。切换模式时保留图片列表，删除或替换图片须核对用户意图。
- 预算的每个分项在最后一页依次列出硬件价格、服务费、分类合计。CRM 根据参与计费的硬件金额分配整单服务费，固定费用没有可计费项时单列项目服务分类。总表和占比按含费分类金额显示，整单折扣和金额调整按原报价处理。不得再次加收服务费。
- 更新完整 Skill 并刷新 MCP 工具，用 `crm_capabilities` 核对 1.15.8，保留现有连接。

## 结算单服务费参与优惠（2026-12-23，Skill 1.21.16 / MCP 1.15.9）

- 结算单每条服务费（`adjustments[]` 中 `kind="SERVICE_FEE"`）新增可选字段 `includeInDiscount`（布尔值，默认 `true`，历史结算单保持原口径）。
- 设为 `false` 时，该笔服务费不计入优惠基数 `discountBase`，比例折扣与固定金额优惠均只作用在参与优惠的产品和其余 `includeInDiscount: true` 的服务费上，实现「只给产品打折、服务费不打折」。
- `patchSettlementAction` 局部更新省略 `includeInDiscount` 时保留原值；示例：仅将某条服务费设为不参与优惠，传 `{"adjustments":[{"id":"<服务费ID>","includeInDiscount":false}]}`，随后读取 `crm_get_record` 核对 `computedTotals`。
- 更新完整 Skill 并刷新 MCP 工具，用 `crm_capabilities` 核对 1.15.9，保留现有连接。

## 结算单多档不同比例服务费（2026-12-23，Skill 1.21.17 / MCP 1.15.10）

- 结算单支持对不同设备/品类分别配置不同服务费比例：
  - `adjustments[].applyScope`：`"ALL"`（默认，适用所有勾选 `includeInServiceFee=true` 且未单独指派给其他档位的设备/组合，100% 兼容历史单据）或 `"ASSIGNED"`（仅对 `serviceFeeAdjustmentId` 指向本条 `id` 的设备/组合计费）。
  - `items[].serviceFeeAdjustmentId` 与 `pricingGroups[].serviceFeeAdjustmentId`：指向同一结算单内某条 `kind="SERVICE_FEE"` 且 `mode="PERCENTAGE"` 的 `adjustments[].id`；设为 `null` 或省略则走默认 `ALL` 档位。组合内设备自动继承所属组合的服务费档位。
- 单次新建并指派示例（`patchSettlementAction`）：先生成全局唯一 UUID `<newFeeId>`，在 `adjustments` 中新增 `{"id":"<newFeeId>","kind":"SERVICE_FEE","mode":"PERCENTAGE","label":"灯光安装服务费","rate":0.1,"amount":0,"applyScope":"ASSIGNED","includeInDiscount":true}`，同时在 `items` 中为对应灯具传入 `{"rowKey":"<已有rowKey>","serviceFeeAdjustmentId":"<newFeeId>"}`。未指派的其他计服务费设备自动继续按原有 `ALL` 默认服务费计费，不会重复收费。
- 写入后通过 `crm_get_record` 核对 `computedTotals.serviceFeeBases`（各档计费基数）、`serviceFees`（各档金额）、`unassignedServiceBase`（未指派基数）与 `settlementTotal`。更新完整 Skill 并刷新 MCP 工具，用 `crm_capabilities` 核对 1.15.10，保留现有连接。
