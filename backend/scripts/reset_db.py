from datetime import datetime, timedelta
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app.core.security import hash_password
from app.db.database import Base, SessionLocal, engine
from app.models.event import Event
from app.models.feedback import Feedback
from app.models.registration import Registration
from app.models.user import User


def dt(days: int, hour: int, minute: int = 0) -> datetime:
    base = datetime.now().replace(hour=hour, minute=minute, second=0, microsecond=0)
    return base + timedelta(days=days)


def reset_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        admin = User(
            full_name="Administrator USV",
            email="admin@usv.ro",
            password_hash=hash_password("admin123"),
            role="admin",
        )
        organizer_1 = User(
            full_name="Centrul de Consiliere si Orientare in Cariera",
            email="cariera@usv.ro",
            password_hash=hash_password("organizer123"),
            role="organizer",
        )
        organizer_2 = User(
            full_name="Asociatia Studentilor USV",
            email="asociatia@usv.ro",
            password_hash=hash_password("organizer123"),
            role="organizer",
        )
        organizer_3 = User(
            full_name="Facultatea de Inginerie Electrica si Stiinta Calculatoarelor",
            email="fiesc@usv.ro",
            password_hash=hash_password("organizer123"),
            role="organizer",
        )
        student_1 = User(
            full_name="Cristina Andrei",
            email="cristina.andrei@student.usv.ro",
            password_hash=hash_password("student123"),
            role="student",
        )
        student_2 = User(
            full_name="Mihai Ionescu",
            email="mihai.ionescu@student.usv.ro",
            password_hash=hash_password("student123"),
            role="student",
        )
        student_3 = User(
            full_name="Ioana Pavel",
            email="ioana.pavel@student.usv.ro",
            password_hash=hash_password("student123"),
            role="student",
        )
        student_4 = User(
            full_name="Vlad Popa",
            email="vlad.popa@student.usv.ro",
            password_hash=hash_password("student123"),
            role="student",
        )
        student_5 = User(
            full_name="Ana Dumitru",
            email="ana.dumitru@student.usv.ro",
            password_hash=hash_password("student123"),
            role="student",
        )

        db.add_all([
            admin,
            organizer_1,
            organizer_2,
            organizer_3,
            student_1,
            student_2,
            student_3,
            student_4,
            student_5,
        ])
        db.flush()

        events = [
            Event(
                title="Conferinta Nationala de Inteligenta Artificiala",
                description="Prezentari si discutii despre aplicatii moderne de AI in educatie si industrie.",
                start_time=dt(5, 9),
                end_time=dt(5, 16),
                location='Aula "Joseph Schmidt", USV',
                category="Conferinte",
                organizer=organizer_1.full_name,
                organizer_id=organizer_1.id,
                max_participants=120,
                status="approved",
            ),
            Event(
                title="Workshop: Dezvolta-ti abilitatile de leadership",
                description="Atelier practic pentru studenti interesati de coordonare de echipe si proiecte.",
                start_time=dt(7, 10),
                end_time=dt(7, 14),
                location="Corp E, Sala E101",
                category="Workshop-uri",
                organizer=organizer_2.full_name,
                organizer_id=organizer_2.id,
                max_participants=2,
                status="approved",
            ),
            Event(
                title="Targul de Cariere USV 2026",
                description="Companii, stagii, internship-uri si oportunitati pentru studenti si absolventi.",
                start_time=dt(10, 10),
                end_time=dt(10, 16),
                location="Cantina USV",
                category="Targuri de cariere",
                organizer=organizer_1.full_name,
                organizer_id=organizer_1.id,
                max_participants=300,
                status="approved",
            ),
            Event(
                title="USV Code Challenge",
                description="Concurs de programare pentru studenti, cu probleme algoritmice si premii.",
                start_time=dt(14, 9),
                end_time=dt(14, 18),
                location="Laborator L2",
                category="Concursuri",
                organizer=organizer_3.full_name,
                organizer_id=organizer_3.id,
                max_participants=40,
                status="approved",
            ),
            Event(
                title="Festivitatea de Absolvire 2026",
                description="Ceremonie dedicata absolventilor USV si comunitatii academice.",
                start_time=dt(25, 11),
                end_time=dt(25, 13),
                location="Sala Polivalenta, USV",
                category="Festivitati",
                organizer="Universitatea Stefan cel Mare din Suceava",
                organizer_id=organizer_2.id,
                max_participants=500,
                status="approved",
            ),
            Event(
                title="Seara Voluntarilor USV",
                description="Intalnire pentru studenti interesati de proiecte civice si activitati de voluntariat.",
                start_time=dt(3, 17),
                end_time=dt(3, 19),
                location="Auditorium Corp F",
                category="Workshop-uri",
                organizer=organizer_2.full_name,
                organizer_id=organizer_2.id,
                max_participants=60,
                status="approved",
            ),
            Event(
                title="Demo Day Start-up Student",
                description="Prezentari de idei antreprenoriale dezvoltate de studenti si mentori locali.",
                start_time=dt(12, 13),
                end_time=dt(12, 17),
                location="Observatorul Astronomic USV",
                category="Conferinte",
                organizer=organizer_1.full_name,
                organizer_id=organizer_1.id,
                max_participants=90,
                status="approved",
            ),
            Event(
                title="Hackathon Green Campus",
                description="Maraton de prototipare pentru solutii digitale dedicate unui campus sustenabil.",
                start_time=dt(18, 9),
                end_time=dt(19, 18),
                location="Corp C, Laboratoare Informatica",
                category="Concursuri",
                organizer=organizer_3.full_name,
                organizer_id=organizer_3.id,
                max_participants=4,
                status="approved",
            ),
            Event(
                title="Meet the Employers: IT si Inginerie",
                description="Discutii directe cu angajatori, sesiuni de CV review si interviuri rapide.",
                start_time=dt(21, 10),
                end_time=dt(21, 15),
                location="Hol Corp E",
                category="Targuri de cariere",
                organizer=organizer_1.full_name,
                organizer_id=organizer_1.id,
                max_participants=160,
                status="approved",
            ),
            Event(
                title="Noaptea Cercetatorilor USV",
                description="Propunere de eveniment cu experimente, demonstratii si tururi de laborator.",
                start_time=dt(28, 18),
                end_time=dt(28, 22),
                location="Campus USV",
                category="Conferinte",
                organizer=organizer_3.full_name,
                organizer_id=organizer_3.id,
                max_participants=200,
                status="pending",
            ),
            Event(
                title="Atelier CV si profil LinkedIn",
                description="Propunere pentru o sesiune practica dedicata studentilor aflati in cautarea unui internship.",
                start_time=dt(6, 12),
                end_time=dt(6, 14),
                location="Corp E, Sala E203",
                category="Workshop-uri",
                organizer=organizer_1.full_name,
                organizer_id=organizer_1.id,
                max_participants=35,
                status="pending",
            ),
            Event(
                title="Eveniment test fara detalii complete",
                description="Propunere respinsa in demo pentru a exemplifica starea rejected.",
                start_time=dt(2, 10),
                end_time=dt(2, 11),
                location="Online",
                category="Conferinte",
                organizer=organizer_2.full_name,
                organizer_id=organizer_2.id,
                max_participants=20,
                status="rejected",
            ),
        ]

        db.add_all(events)
        db.flush()

        registrations = [
            Registration(
                event_id=events[0].id,
                participant_name=student_1.full_name,
                participant_email=student_1.email,
                status="registered",
            ),
            Registration(
                event_id=events[1].id,
                participant_name=student_1.full_name,
                participant_email=student_1.email,
                status="registered",
            ),
            Registration(
                event_id=events[1].id,
                participant_name=student_2.full_name,
                participant_email=student_2.email,
                status="registered",
            ),
            Registration(
                event_id=events[1].id,
                participant_name=student_3.full_name,
                participant_email=student_3.email,
                status="waitlist",
            ),
            Registration(
                event_id=events[2].id,
                participant_name=student_1.full_name,
                participant_email=student_1.email,
                status="registered",
            ),
            Registration(
                event_id=events[2].id,
                participant_name=student_2.full_name,
                participant_email=student_2.email,
                status="registered",
            ),
            Registration(
                event_id=events[2].id,
                participant_name=student_4.full_name,
                participant_email=student_4.email,
                status="registered",
            ),
            Registration(
                event_id=events[3].id,
                participant_name=student_3.full_name,
                participant_email=student_3.email,
                status="registered",
            ),
            Registration(
                event_id=events[3].id,
                participant_name=student_5.full_name,
                participant_email=student_5.email,
                status="registered",
            ),
            Registration(
                event_id=events[5].id,
                participant_name=student_4.full_name,
                participant_email=student_4.email,
                status="registered",
            ),
            Registration(
                event_id=events[5].id,
                participant_name=student_5.full_name,
                participant_email=student_5.email,
                status="registered",
            ),
            Registration(
                event_id=events[7].id,
                participant_name=student_1.full_name,
                participant_email=student_1.email,
                status="registered",
            ),
            Registration(
                event_id=events[7].id,
                participant_name=student_2.full_name,
                participant_email=student_2.email,
                status="registered",
            ),
            Registration(
                event_id=events[7].id,
                participant_name=student_3.full_name,
                participant_email=student_3.email,
                status="registered",
            ),
            Registration(
                event_id=events[7].id,
                participant_name=student_4.full_name,
                participant_email=student_4.email,
                status="registered",
            ),
            Registration(
                event_id=events[7].id,
                participant_name=student_5.full_name,
                participant_email=student_5.email,
                status="waitlist",
            ),
        ]

        db.add_all(registrations)
        db.flush()

        db.add_all(
            [
                Feedback(
                    event_id=events[0].id,
                    participant_email=student_1.email,
                    rating=5,
                    comment="Eveniment foarte bine organizat.",
                ),
                Feedback(
                    event_id=events[1].id,
                    participant_email=student_1.email,
                    rating=4,
                    comment="Workshop util si interactiv.",
                ),
                Feedback(
                    event_id=events[1].id,
                    participant_email=student_2.email,
                    rating=5,
                    comment="Mi-au placut exercitiile de echipa.",
                ),
                Feedback(
                    event_id=events[2].id,
                    participant_email=student_1.email,
                    rating=5,
                    comment="Foarte util pentru oportunitati de internship.",
                ),
                Feedback(
                    event_id=events[2].id,
                    participant_email=student_4.email,
                    rating=4,
                    comment="As fi vrut mai multe companii tehnice.",
                ),
                Feedback(
                    event_id=events[3].id,
                    participant_email=student_3.email,
                    rating=5,
                    comment="Probleme bine alese si atmosfera buna.",
                ),
                Feedback(
                    event_id=events[5].id,
                    participant_email=student_4.email,
                    rating=4,
                    comment="Un eveniment bun pentru networking.",
                ),
                Feedback(
                    event_id=events[7].id,
                    participant_email=student_1.email,
                    rating=5,
                    comment="Hackathon intens, dar foarte bine organizat.",
                ),
                Feedback(
                    event_id=events[7].id,
                    participant_email=student_2.email,
                    rating=4,
                    comment="Mentorii au fost de mare ajutor.",
                ),
            ]
        )

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    reset_database()
    print("Database reset complete.")
    print("Demo accounts:")
    print("  admin@usv.ro / admin123")
    print("  cariera@usv.ro / organizer123")
    print("  asociatia@usv.ro / organizer123")
    print("  fiesc@usv.ro / organizer123")
    print("  cristina.andrei@student.usv.ro / student123")
