from fastapi import APIRouter, Depends, HTTPException, Path, Query, Request, Response
from fastapi.concurrency import run_in_threadpool

from middleware.verify_token import verify_token
from services.firebase_service import delete_scan, delete_user_data, get_user_scans
from services.rate_limit import limiter

router = APIRouter()


@router.get("/history")
@limiter.limit("60/minute")
async def history(
    request: Request,
    limit: int = Query(50, ge=1, le=100),
    decoded: dict = Depends(verify_token),
):
    scans = await run_in_threadpool(get_user_scans, decoded["uid"], limit)
    for scan in scans:
        if hasattr(scan.get("createdAt"), "isoformat"):
            scan["createdAt"] = scan["createdAt"].isoformat()
    return scans


@router.delete("/history/{scan_id}", status_code=204)
@limiter.limit("60/minute")
async def remove_scan(
    request: Request,
    scan_id: str = Path(pattern=r"^[A-Za-z0-9_-]{1,64}$"),
    decoded: dict = Depends(verify_token),
):
    # Someone else's scan and a missing one look the same, so IDs can't be probed.
    if not await run_in_threadpool(delete_scan, decoded["uid"], scan_id):
        raise HTTPException(404, "That report no longer exists.")
    return Response(status_code=204)


@router.delete("/history")
@limiter.limit("10/minute")
async def remove_all(request: Request, decoded: dict = Depends(verify_token)):
    """Delete every saved report and the profile details stored for this user."""
    return {"deleted": await run_in_threadpool(delete_user_data, decoded["uid"])}
