"""Clause taxonomy: the closed set of categories the engine may assign."""
from __future__ import annotations

from enum import Enum


class ClauseCategory(str, Enum):
    TERMINATION = "termination"
    AUTO_RENEWAL = "auto_renewal"
    LIABILITY_CAP = "liability_cap"
    INDEMNITY = "indemnity"
    IP_ASSIGNMENT = "ip_assignment"
    CONFIDENTIALITY = "confidentiality"
    NON_COMPETE = "non_compete"
    NON_SOLICIT = "non_solicit"
    NON_DISPARAGEMENT = "non_disparagement"
    ARBITRATION = "arbitration"
    CLASS_WAIVER = "class_action_waiver"
    GOVERNING_LAW = "governing_law"
    DATA_PRIVACY = "data_privacy"
    MONITORING = "monitoring_surveillance"
    PAYMENT_TERMS = "payment_terms"
    PENALTIES = "penalties_liquidated_damages"
    UNILATERAL_AMENDMENT = "unilateral_amendment"
    EXCLUSIVITY = "exclusivity"
    WARRANTY_DISCLAIMER = "warranty_disclaimer"
    ASSIGNMENT = "assignment_of_contract"
    FORCE_MAJEURE = "force_majeure"
    DISPUTE_VENUE = "dispute_venue"
    COMPENSATION = "compensation_benefits"
    SCOPE_DUTIES = "scope_duties"
    OTHER = "other"


class Severity(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class Vital(str, Enum):
    """The five risk dimensions shown on the dashboard (0-100, higher = riskier)."""

    FINANCIAL = "financial_risk"
    PRIVACY = "privacy_exposure"
    POWER_BALANCE = "power_balance"
    EXIT_FREEDOM = "exit_freedom"
    IP_OWNERSHIP = "ip_ownership_risk"
