# 睿光 CRM · AI 助手接入包

**业务系统** · Skill 1.21.17 · MCP 1.15.10 · 文档更新 2026-12-23

让获授权的 AI 助手连接睿光 CRM，按业务流程查客户、整理方案、制作报价和核对收款。**MCP 负责连接系统，Skill 说明每项业务该怎样处理。** 仓库只提供公开接入资料，不含 CRM 源码、客户数据或真实凭据。

[自动接入](AGENT_SETUP.md) · [手动配置与排错](接入说明.md) · [业务技能](rigvon-crm/SKILL.md) · [版本清单](manifest.json)

## 第一次接入

1. **确认客户端支持远程 MCP 和自定义认证请求头。** 在 CRM 的「AI 能力」里点击「复制一键接入指令」，将不含 Token 的指令发给目标助手。
2. **先让助手检查环境。** 它会读取[接入指南](AGENT_SETUP.md)，准备连接和完整的 `rigvon-crm` 技能，包括 `references/` 目录。若客户端要求手动配置，按[手动接入说明](接入说明.md)完成。
3. **给这个助手单独配置凭据。** 客户端准备好后，由管理员为获授权的连接创建专用 Token，或沿用该连接已有的有效 Token。优先使用客户端的凭据管理功能。不要在公开问题、截图、群聊或示例配置里留下 Token。
4. **分别检查连接与技能。** 在实际客户端调用 `crm_capabilities`，确认返回的助手身份与授权一致。再确认业务技能和参考文档已加载。接入测试只读能力清单，无需新建测试单据。

## 已经连接过

在「AI 能力」选择「复制更新指令」，保留现有连接与有效凭据，更新完整技能，刷新 MCP 工具后再做只读验证。若已安装却找不到工具，先查看[客户端连接排查](rigvon-crm/references/connection.md)。同一账号下的多个 Grok Bot 可能共用连接器，需要分别核对实际身份。

## 业务说明与配置示例

| 要处理的任务 | 对应资料 |
| --- | --- |
| 查询客户、维护业务记录和处理交付 | [业务流程](rigvon-crm/references/workflows.md) |
| 按图纸盘点、配置设备与制作报价 | [报价指南](rigvon-crm/references/quoting.md) |
| 处理收据相关业务 | [收据指南](rigvon-crm/references/receipts.md) |
| 核对客户端配置格式 | [通用示例](mcp-config.example.json) · [Codex](examples/codex.toml) · [Claude Code](examples/claude-code.mcp.json) |

服务地址为 `https://crm.rigvon.cn:8443/api/mcp`，使用 Streamable HTTP 和 Bearer Token。实际可用操作以服务端实时返回为准。源码、SQL、部署、账号及 Token 管理不在业务接口范围内。删除、清空、作废和移除已有明细仍需 CRM 管理员确认。

## 最近一次功能更新

2026-12-23 · 结算单支持多档不同比例服务费（`adjustments[].applyScope` 区分 `ALL` / `ASSIGNED`，`items[].serviceFeeAdjustmentId` 与 `pricingGroups[].serviceFeeAdjustmentId` 可将设备或组合指定到不同比例的服务费档位，且各档独立支持 `includeInDiscount`），自动避免重复计费并兼容既有单据；PDF/Excel 明细与 MCP `computedTotals.serviceFeeBases` 全链路一致。[查看结算说明](rigvon-crm/references/workflows.md#结算单多档不同比例服务费2026-12-23skill-12117--mcp-11510) · [历次版本记录](https://github.com/Appleyancheng-art/rigvon-crm-agent/blob/main/CHANGELOG.md)
