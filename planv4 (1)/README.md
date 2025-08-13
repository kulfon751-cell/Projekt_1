# Plan Produkcji - System Zarządzania Harmonogramem

Profesjonalny system planowania produkcji z widokiem Gantta, importem danych CSV/XLSX i systemem ról użytkowników.

## 🚀 Funkcjonalności

### 🔐 System Ról
- **Admin** - pełne uprawnienia (import/zmiany danych)
  - Login: `Admin` 
  - Hasło: `Admin1234`
- **Produkcja** - tylko podgląd (bez możliwości zmian)

### 📊 Widok Gantta
- Jednolita siatka z sticky kolumną maszyn
- Automatyczne pakowanie operacji w linie
- Wirtualizacja dla wydajności (do 50k rekordów)
- Linia czasu rzeczywistego
- Deterministyczne kolory maszyn i zleceń
- Marszruty połączeń między operacjami

### 📥 Import Danych
- Obsługa CSV, XLSX, XLSM (do 50k wierszy)
- Strumieniowy import w Web Workers
- Kreator mapowania kolumn z auto-detekcją
- Profile mapowania (zapisz/załaduj/domyślny)
- Walidacja i diagnostyka błędów
- Progress bar z możliwością anulowania

### 🔍 Wyszukiwanie i Filtrowanie
- Wyszukiwarka wielokrotnego wyboru zleceń
- Auto-dopasowanie widoku do wybranych operacji
- Tryb wielomarszruty z kolorami per zlecenie
- Filtry zasobów, partii i operacji
- Wklejanie list ID zleceń

### 📤 Eksporty
- PNG/PDF - wizualizacja całego Gantta
- CSV - dane z aktualnymi filtrami
- Nazwy plików z zakresem czasu/ID zleceń

## 📋 Wymagane Kolumny

### Obowiązkowe
- **Numer zlecenia** - identyfikator operacji
- **Zasób/Maszyna** - nazwa stanowiska pracy  
- **Data rozpoczęcia** - planowany start
- **Data zakończenia** - planowany koniec

### Opcjonalne
- **Nr operacji** - numer operacji w zleceniu
- **Nr partii** - identyfikator partii
- **Ilość** - planowana ilość
- **ID operacji** - unikalny identyfikator operacji
- **Kolejność** - sekwencja operacji
- **Uwagi** - dodatkowe notatki

## 📅 Obsługiwane Formaty Dat

System automatycznie rozpoznaje polskie formaty dat:

```
dd.MM.yyyy HH:mm:ss
dd.MM.yyyy HH:mm
dd.MM.yyyy
dd-MM-yyyy HH:mm:ss
dd-MM-yyyy HH:mm
dd-MM-yyyy
yyyy-MM-dd HH:mm:ss
yyyy-MM-dd HH:mm
yyyy-MM-dd
dd/MM/yyyy HH:mm:ss
dd/MM/yyyy HH:mm
dd/MM/yyyy
yyyy/MM/dd HH:mm:ss
```

**Uwaga:** Daty bez godziny są ustawiane na 00:00. Strefa czasowa: Europe/Warsaw.

## 🏷️ Aliasy Kolumn

System rozpoznaje polskie i angielskie nazwy kolumn:

### Numer zlecenia
`order no`, `order no.`, `zlecenie`, `numer zlecenia`, `nr zlecenia`

### Zasób/Maszyna  
`resource`, `machine`, `maszyna`, `stanowisko`, `gniazdo`

### Data rozpoczęcia
`start`, `start time`, `początek`, `poczatek`, `od`

### Data zakończenia
`end`, `end time`, `koniec`, `do`

## 🛠️ Uruchomienie

### Środowisko deweloperskie
```bash
npm install
npm run dev
```

### Build produkcyjny (web)
```bash
npm run build:web
npm start
```

### Build portable (Electron)
```bash
# Build aplikacji webowej
npm run build:web

# Build portable .exe
npm run build:portable

# Uruchomienie w trybie desktop (dev)
npm run dev:desktop
```

**Artefakt:** `dist/PlanProdukcji-Portable.exe`

## 📁 Struktura Projektu

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API endpoints
│   ├── globals.css        # Style globalne
│   ├── layout.tsx         # Layout główny
│   └── page.tsx           # Strona główna
├── components/            # Komponenty React
│   ├── auth/              # Autentykacja
│   ├── gantt/             # Widok Gantta
│   ├── import/            # Import danych
│   ├── layout/            # Layout komponenty
│   ├── toolbar/           # Narzędzia
│   └── ui/                # Komponenty UI
├── lib/                   # Biblioteki pomocnicze
│   ├── auth.ts            # Logika autentykacji
│   ├── colors.ts          # Generowanie kolorów
│   ├── date-utils.ts      # Parsowanie dat
│   ├── field-mapping.ts   # Mapowanie kolumn
│   ├── lane-packing.ts    # Pakowanie linii
│   ├── types.ts           # Typy TypeScript
│   ├── utils.ts           # Narzędzia
│   ├── import/            # Logika importu
│   └── export/            # Logika eksportu
├── store/                 # Stan aplikacji (Zustand)
├── demo/                  # Dane demonstracyjne
├── profiles/              # Profile mapowania
└── electron/              # Konfiguracja Electron
```

## 🔧 Technologie

- **Next.js 14** - Framework React z App Router
- **React 18** - Biblioteka UI z hooks
- **TypeScript** - Typowanie statyczne
- **Tailwind CSS** - Style CSS utility-first
- **Framer Motion** - Animacje i przejścia
- **Zustand** - Zarządzanie stanem aplikacji
- **date-fns** - Operacje na datach (locale pl)
- **papaparse** - Parser CSV z streaming
- **xlsx** - Parser Excel (XLSX/XLSM)
- **html-to-image** - Eksport PNG
- **jsPDF** - Eksport PDF
- **react-window** - Wirtualizacja list
- **Lucide React** - Ikony SVG
- **Electron** - Desktop wrapper (portable)

## ⚡ Wydajność

### KPI Docelowe
- **TTFR ≤ 3s** (10k rekordów), **≤ 8s** (50k rekordów)
- **FPS ≥ 55** przy przewijaniu Gantta
- **Pamięć < 300 MB** (50k rekordów)

### Optymalizacje
- Strumieniowy import w Web Workers
- Wirtualizacja wierszy (react-window)
- Memoizacja obliczeń layout-u
- Indeksowanie operacji po zasobach
- Chunked processing (1000 wierszy/chunk)

## 🖥️ Wymagania Systemowe

- **Node.js** 18.17+
- **npm** lub **yarn**
- **Windows 10/11** (dla wersji Electron)
- **RAM** 4GB+ (zalecane 8GB dla dużych datasetów)
- **Dysk** 100MB wolnego miejsca

## 🔒 Bezpieczeństwo

- HttpOnly cookies dla sesji
- Walidacja uprawnień na API endpoints
- Context isolation w Electron
- Sandbox mode dla renderer process
- Brak połączeń zewnętrznych w trybie portable
- Blokada nawigacji poza localhost

## 📦 Wersja Portable

### Funkcjonalności
- **Single instance lock** - tylko jedna instancja aplikacji
- **Auto-port detection** - zakres 5123-5199
- **Magazyn danych**: `%LOCALAPPDATA%/PlanProdukcji` lub `./data` (obok EXE)
- **Działanie z dysku sieciowego** (UNC paths)
- **Zapamiętywanie** rozmiaru/położenia okna
- **Offline** - zero zależności zewnętrznych

### Uruchomienie
1. Pobierz `PlanProdukcji-Portable.exe`
2. Uruchom z dowolnej lokalizacji (lokalnej lub sieciowej)
3. Aplikacja automatycznie:
   - Znajdzie wolny port
   - Uruchomi lokalny serwer
   - Otworzy okno aplikacji

## 📊 Dane Demonstracyjne

Plik `demo/Demo.csv` zawiera przykładowe dane produkcyjne:
- 15 operacji na 8 maszynach
- 8 różnych zleceń
- Różne partie i ilości
- Polskie formaty dat i nazwy

## 🎯 Profile Mapowania

### Domyślny profil (`profiles/default.mapping.json`)
```json
{
  "mapping": {
    "orderNo": "Numer zlecenia",
    "resource": "Maszyna", 
    "startTime": "Data rozpoczęcia",
    "endTime": "Data zakończenia",
    "opNo": "Nr operacji",
    "partNo": "Nr partii",
    "qty": "Ilość",
    "notes": "Uwagi"
  }
}
```

### Auto-detekcja
- Hash nagłówków dla dopasowania profili
- Normalizacja bez diakrytyków
- Case-insensitive matching
- Aliasy polskie i angielskie

## 🚨 Ograniczenia

- **Maksymalnie 50 000 wierszy** na import
- **Formaty plików**: CSV, XLSX, XLSM
- **Strefa czasowa**: Europe/Warsaw (fixed)
- **Język interfejsu**: Polski (pl-PL)
- **Platforma desktop**: Windows 10/11

## 📝 Licencja

Proprietary - wszystkie prawa zastrzeżone

---

**Wersja:** 1.0.0  
**Data:** Styczeń 2025  
**Autor:** Plan Produkcji Team