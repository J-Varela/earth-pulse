"""Initialize database tables"""
from app.core.database import Base, engine
from app.models.earthquake import Earthquake
from app.models.storm import Storm
from app.models.volcanic_activity import VolcanicActivity

def init_db():
    """Create all database tables"""
    Base.metadata.create_all(bind=engine)
    print("✓ Database tables created successfully!")

if __name__ == "__main__":
    init_db()
