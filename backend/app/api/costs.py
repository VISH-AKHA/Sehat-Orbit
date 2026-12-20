from fastapi import APIRouter, HTTPException
from app.schemas.cost import (
    CostEstimateRequest,
    CostEstimateResponse,
    ProceduresMetaResponse,
)
from app.services.cost_service import estimate_procedure_cost, get_procedures_metadata

router = APIRouter(prefix="/costs", tags=["Cost Estimator"])


@router.get("/procedures", response_model=ProceduresMetaResponse)
def list_cost_procedures() -> ProceduresMetaResponse:
    return ProceduresMetaResponse(**get_procedures_metadata())


@router.post("/estimate", response_model=CostEstimateResponse)
def estimate_cost(payload: CostEstimateRequest) -> CostEstimateResponse:
    result = estimate_procedure_cost(payload)
    if not result:
        raise HTTPException(
            status_code=404,
            detail=f"No cost benchmark found for procedure '{payload.procedure_name}'",
        )
    return CostEstimateResponse(**result)
