# Change Request: Saját tool beépítése

Szükségem lenne arra, hogy a jelenlegi core funkciókhoz hasonlóan elérhető legyen a rendszerben egy listCategories() függvény,
amely kilistássza az összes kategóriát az adatbázisból. Ez a listCategory az askAgentbe van bekötve, és amikor a felhasználó azt kérdezi, hogy
milyen kategóriák vannak, akkor SELECT DISTINT -el kilistázza a kategóriákat.

## Sikerkritérium

- SELECT DISTINT használata
- LIMIT 25 bekötve
- Zárójelben mögé írva, hogy hány darab termék van, amely ezt a kategóriát használja.
