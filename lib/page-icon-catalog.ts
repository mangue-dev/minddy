// The Hugeicons a page or a database can take as its icon (MIN-1153), by
// category, in the order the picker shows them. Names only: the drawings load
// with the picker or with the first page that shows one
// (components/page-icon-data.ts). A name is the Hugeicons export without its
// "Icon" suffix, and the server accepts no other.

export const PAGE_ICON_CATEGORIES = [
  {
    id: "documents",
    names: [
      "File01", "File02", "Note01", "Note", "NotebookPen", "Notebook", "BookOpen01", "Book02",
      "Books01", "Bookshelf01", "Library", "Folder01", "FolderOpen", "FolderLibrary",
      "FolderKanban", "Archive", "Clipboard", "ClipboardList", "Task01", "TaskDaily01",
      "License", "Invoice01", "Newspaper", "Quote", "QuillWrite01", "PenTool01", "Pencil",
      "PencilRuler", "Calendar03", "CalendarClock", "CalendarDays", "Presentation01",
      "PresentationBarChart01", "TextFont", "TextCreation", "BookmarkPlus", "Bookmark01",
      "Album01", "Attachment01",
    ],
  },
  {
    id: "work",
    names: [
      "Briefcase01", "BriefcaseBusiness", "Building03", "Building06", "Analytics01",
      "ChartBarIncreasing", "ChartLineData01", "ChartGantt", "ChartRing", "Target02",
      "Rocket01", "Idea01", "Bulb", "Award01", "Medal01", "Trophy", "Crown", "Diamond02",
      "Money03", "MoneyBag02", "Wallet01", "Coins01", "Bank", "Banknote", "Store01",
      "ShoppingCart01", "ShoppingBag01", "Package", "Truck", "Handshake", "Puzzle", "Flag02",
      "Pin", "Megaphone01", "Strategy", "Kanban", "DashboardSquare01", "Timer01", "Hourglass",
      "AlarmClock", "Clock01", "Tag01", "Ticket01", "Gift",
    ],
  },
  {
    id: "tech",
    names: [
      "Code", "CodeSquare", "CodeFolder", "ComputerTerminal01", "Terminal", "Database01",
      "DatabaseLightning", "Server", "ServerStack01", "CloudServer", "Cpu", "Chip02", "Laptop",
      "Computer", "Smartphone", "Keyboard", "Mouse01", "Bug01", "GitBranch", "GitPullRequest",
      "GitMerge", "Github", "Api", "ApiGateway", "Robot01", "AiBrain01", "AiChip", "AiIdea",
      "AiMagic", "BrainCircuit", "Settings02", "Wrench01", "Tools", "Plug01", "Wifi01",
      "Shield01", "LockKey", "Key01", "FingerprintScan", "Globe02", "Link01", "Layers01",
      "Cube",
    ],
  },
  {
    id: "communication",
    names: [
      "Mail01", "MailOpen01", "Inbox", "Sent", "MessageMultiple01", "Message01", "Chatting01",
      "Comment01", "Call02", "PhoneCall", "Notification01", "BellRing", "Share01", "Mic01",
      "Video01", "Camera01", "Image01", "Images", "Music01", "Headphones", "Radio01", "Tv01",
      "Speaker", "Podcast", "Feather", "MailAtSign01", "MessageSquareText", "ChatBot",
    ],
  },
  {
    id: "places",
    names: [
      "Home01", "House03", "Building01", "Hospital01", "School01", "University",
      "GraduationCap", "City01", "Map", "MapPin", "Location01", "Compass01", "Airplane01",
      "PlaneTakeoff", "Car01", "Bus01", "Train01", "Bicycle01", "Ship", "Anchor", "Luggage01",
      "Hotel01", "Tent", "Mountain", "Beach", "UserGroup", "User03", "TeamWork", "Baby01",
      "Smile", "Happy01", "HeartHandshake",
    ],
  },
  {
    id: "nature",
    names: [
      "Sun01", "Moon02", "SunMoon", "Cloud", "CloudSunRain", "CloudSnow", "Snowflake",
      "Rainbow", "Fire", "Flash", "Leaf01", "Tree01", "TreePalm", "Plant01", "FlowerPot",
      "Flower", "Cactus", "Mushroom01", "Earth", "Wind", "RainDrop", "Bird", "Cat", "Fish",
      "PawPrint", "Apple", "Cherry", "Watermelon", "Carrot", "Coffee01", "Tea", "Pizza01",
      "Cake", "IceCream01", "Cookie", "Beer",
    ],
  },
  {
    id: "hobbies",
    names: [
      "GameController01", "Gamepad01", "Dice", "Chess01", "PaintBoard", "PaintBrush01",
      "Palette", "Guitar", "Drum", "Film01", "FilmRoll01", "Football", "Basketball01",
      "TennisBall", "GolfBall", "Dumbbell01", "RunningShoes", "Swimming", "Yoga01",
      "Medicine02", "Pill", "Stethoscope", "Health", "ChefHat", "Restaurant01", "Fork",
      "PartyPopper", "Balloons", "Fireworks", "BookHeart",
    ],
  },
  {
    id: "symbols",
    names: [
      "Star", "Stars", "Sparkles", "Heart", "CheckmarkCircle02", "CheckmarkBadge01", "Tick02",
      "Cancel01", "AlertCircle", "InformationCircle", "HelpCircle", "MagicWand01", "Zap",
      "Infinity01", "Flag01", "Eye", "Search01", "Filter", "Grid", "Circle", "Square",
      "Triangle", "Hexagon", "Refresh", "Repeat", "Shuffle", "Hash", "At", "Percent",
      "PlusSign", "Atom01", "CircleDot",
    ],
  },
] as const satisfies readonly { id: string; names: readonly string[] }[];

export type PageIconCategory = (typeof PAGE_ICON_CATEGORIES)[number]["id"];
export type PageIconName = (typeof PAGE_ICON_CATEGORIES)[number]["names"][number];

const NAMES: ReadonlySet<string> = new Set(PAGE_ICON_CATEGORIES.flatMap((category) => category.names));

/** Whether `name` is one of the icons a page may take. */
export function isPageIconName(name: string): name is PageIconName {
  return NAMES.has(name);
}
