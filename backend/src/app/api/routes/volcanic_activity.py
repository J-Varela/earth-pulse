from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.models.volcanic_activity import VolcanicActivity as VolcanicActivityModel
from app.schemas.volcanic_activity import VolcanicActivity, VolcanicActivityCreate
from app.services.volcanic_activity_service import VolcanicActivityService
from app.core.database import get_db

router = APIRouter()

@router.get("/", response_model=list[VolcanicActivity])
def get_volcanic_activity(db: Session = Depends(get_db)):
    return db.query(VolcanicActivityModel).all()

@router.post("/", response_model=VolcanicActivity)
def create_volcanic_activity(activity: VolcanicActivityCreate, db: Session = Depends(get_db)):
    volcanic_activity = VolcanicActivityModel(**activity.model_dump())
    db.add(volcanic_activity)
    db.commit()
    db.refresh(volcanic_activity)
    return volcanic_activity
