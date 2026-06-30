from app.schemas import RegulationSource


SAMPLE_SOURCES = [
    RegulationSource(
        id="sg-mas-family-office-aml-2026",
        country="新加坡",
        source_name="MAS Regulatory Updates",
        title="新加坡 MAS 强化单一家族办公室反洗钱审查",
        summary="新加坡金融管理局更新家族办公室监管预期，强调资金来源、受益人识别和持续监控。",
        url="https://www.mas.gov.sg/",
        published_at="2026-06-20",
        risk_level="high",
        tags=["MAS", "家族办公室", "反洗钱", "身份规划"],
    ),
    RegulationSource(
        id="ca-investor-pathway-2026",
        country="加拿大",
        source_name="IRCC Program Delivery Updates",
        title="加拿大更新创业与投资类申请材料核验口径",
        summary="加拿大移民部门对投资类和创业类路径的资金证明、商业计划真实性提出更细化审查。",
        url="https://www.canada.ca/en/immigration-refugees-citizenship.html",
        published_at="2026-06-12",
        risk_level="medium",
        tags=["加拿大", "移民", "投资身份", "创业签证"],
    ),
    RegulationSource(
        id="us-eb5-integrity-2026",
        country="美国",
        source_name="USCIS EB-5 Resources",
        title="美国 EB-5 区域中心合规披露要求更新",
        summary="USCIS 对区域中心项目的信息披露、资金路径和投资人风险提示提出更高透明度要求。",
        url="https://www.uscis.gov/working-in-the-united-states/permanent-workers/eb-5-immigrant-investor-program",
        published_at="2026-06-08",
        risk_level="medium",
        tags=["美国", "EB-5", "投资移民", "合规"],
    ),
    RegulationSource(
        id="eu-blue-card-2026",
        country="欧盟",
        source_name="EU Migration and Home Affairs",
        title="欧盟蓝卡薪资门槛与紧缺职业清单调整",
        summary="欧盟成员国继续调整高技能人才通道门槛，技术人才和企业派驻人员需关注本地执行差异。",
        url="https://home-affairs.ec.europa.eu/",
        published_at="2026-05-29",
        risk_level="low",
        tags=["欧盟", "蓝卡", "人才签证", "企业出海"],
    ),
]

