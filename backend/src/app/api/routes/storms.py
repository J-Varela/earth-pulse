from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.storm import Storm as StormModel
from app.schemas.storm import Storm

router = APIRouter()


@router.get("/", response_model=list[Storm])
def get_active_storms(db: Session = Depends(get_db)):
    """Return all currently active tropical cyclones."""
    return db.query(StormModel).filter(StormModel.is_active == True).all()


@router.get("/all", response_model=list[Storm])
def get_all_storms(db: Session = Depends(get_db)):
    """Return all storms (active and recently-ended)."""
    return db.query(StormModel).all()
