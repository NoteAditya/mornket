// Signal sources. All are publisher / newsletter / community feeds. No news aggregators.
export type Channel = "publisher" | "substack" | "vc" | "reddit" | "x" | "arxiv" | "github" | "hn" | "company";
export interface Source {
  id: string; name: string; url: string; channel: Channel; weight: number; // 0.5 – 1.5 editorial weight
  scope: "domain" | "broad"; // domain = always on-topic; broad = filtered for relevance
  home: string; format?: "rss" | "hn" | "arxiv";
  box?: true; // collected by the box collector (Agent Reach), not fetched on Vercel
}
export const CHANNEL_LABEL: Record<Channel, string> = {
  publisher: "Publisher", substack: "Substack", vc: "VC", reddit: "Reddit", x: "X", arxiv: "arXiv", github: "GitHub", hn: "Hacker News", company: "Company",
};
export const SOURCES: Source[] = [
  // Publishers: robotics / physical AI
  { id: "robot-report", name: "The Robot Report", url: "https://www.therobotreport.com/feed/", channel: "publisher", weight: 1.3, scope: "domain", home: "https://www.therobotreport.com" },
  { id: "ieee-robotics", name: "IEEE Spectrum · Robotics", url: "https://spectrum.ieee.org/feeds/topic/robotics.rss", channel: "publisher", weight: 1.3, scope: "domain", home: "https://spectrum.ieee.org/topic/robotics/" },
  { id: "tc-robotics", name: "TechCrunch · Robotics", url: "https://techcrunch.com/category/robotics/feed/", channel: "publisher", weight: 1.3, scope: "domain", home: "https://techcrunch.com/category/robotics/" },
  { id: "tc-hardware", name: "TechCrunch · Hardware", url: "https://techcrunch.com/category/hardware/feed/", channel: "publisher", weight: 1.1, scope: "broad", home: "https://techcrunch.com/category/hardware/" },
  { id: "tc-venture", name: "TechCrunch · Venture", url: "https://techcrunch.com/category/venture/feed/", channel: "publisher", weight: 1.2, scope: "broad", home: "https://techcrunch.com/category/venture/" },
  { id: "tc-ai", name: "TechCrunch · AI", url: "https://techcrunch.com/category/artificial-intelligence/feed/", channel: "publisher", weight: 1.1, scope: "broad", home: "https://techcrunch.com/category/artificial-intelligence/" },
  { id: "crunchbase", name: "Crunchbase News", url: "https://news.crunchbase.com/feed/", channel: "publisher", weight: 1.3, scope: "broad", home: "https://news.crunchbase.com" },
  { id: "verge", name: "The Verge", url: "https://www.theverge.com/rss/index.xml", channel: "publisher", weight: 1.0, scope: "broad", home: "https://www.theverge.com" },
  { id: "axios", name: "Axios", url: "https://api.axios.com/feed/", channel: "publisher", weight: 1.1, scope: "broad", home: "https://www.axios.com" },
  { id: "robohub", name: "Robohub", url: "https://robohub.org/feed/", channel: "publisher", weight: 0.9, scope: "domain", home: "https://robohub.org" },
  { id: "ra-news", name: "Robotics & Automation News", url: "https://www.roboticsandautomationnews.com/feed", channel: "publisher", weight: 0.8, scope: "domain", home: "https://roboticsandautomationnews.com" },
  { id: "mit-robotics", name: "MIT News · Robotics", url: "https://news.mit.edu/topic/mitrobotics-rss.xml", channel: "publisher", weight: 1.0, scope: "domain", home: "https://news.mit.edu/topic/robotics" },
  { id: "dronedj", name: "DroneDJ", url: "https://dronedj.com/feed/", channel: "publisher", weight: 0.8, scope: "domain", home: "https://dronedj.com" },
  { id: "dronelife", name: "DroneLife", url: "https://dronelife.com/feed/", channel: "publisher", weight: 0.8, scope: "domain", home: "https://dronelife.com" },
  { id: "electrek", name: "Electrek", url: "https://electrek.co/feed/", channel: "publisher", weight: 0.9, scope: "broad", home: "https://electrek.co" },
  { id: "ieee-transport", name: "IEEE Spectrum · Transportation", url: "https://spectrum.ieee.org/feeds/topic/transportation.rss", channel: "publisher", weight: 1.0, scope: "broad", home: "https://spectrum.ieee.org/topic/transportation/" },
  // Publishers: hardware & semis
  { id: "ieee-semis", name: "IEEE Spectrum · Semiconductors", url: "https://spectrum.ieee.org/feeds/topic/semiconductors.rss", channel: "publisher", weight: 1.3, scope: "domain", home: "https://spectrum.ieee.org/topic/semiconductors/" },
  { id: "tomshw", name: "Tom's Hardware", url: "https://www.tomshardware.com/feeds/all", channel: "publisher", weight: 1.0, scope: "broad", home: "https://www.tomshardware.com" },
  { id: "eetimes", name: "EE Times", url: "https://www.eetimes.com/feed/", channel: "publisher", weight: 1.2, scope: "domain", home: "https://www.eetimes.com" },
  { id: "register-hpc", name: "The Register · HPC", url: "https://www.theregister.com/on_prem/hpc/headlines.atom", channel: "publisher", weight: 1.0, scope: "broad", home: "https://www.theregister.com/on_prem/hpc/" },
  { id: "register-systems", name: "The Register · Systems", url: "https://www.theregister.com/on_prem/headlines.atom", channel: "publisher", weight: 0.9, scope: "broad", home: "https://www.theregister.com/on_prem/" },
  { id: "nextplatform", name: "The Next Platform", url: "https://www.nextplatform.com/feed/", channel: "publisher", weight: 1.1, scope: "domain", home: "https://www.nextplatform.com" },
  { id: "servethehome", name: "ServeTheHome", url: "https://www.servethehome.com/feed/", channel: "publisher", weight: 0.9, scope: "domain", home: "https://www.servethehome.com" },
  { id: "hackaday", name: "Hackaday", url: "https://hackaday.com/blog/feed/", channel: "publisher", weight: 0.7, scope: "broad", home: "https://hackaday.com" },
  { id: "semiwiki", name: "SemiWiki", url: "https://semiwiki.com/feed/", channel: "publisher", weight: 0.9, scope: "domain", home: "https://semiwiki.com" },
  { id: "digitimes", name: "DIGITIMES", url: "https://www.digitimes.com/rss/daily.xml", channel: "publisher", weight: 1.0, scope: "broad", home: "https://www.digitimes.com" },
  { id: "electronicsweekly", name: "Electronics Weekly", url: "https://www.electronicsweekly.com/feed/", channel: "publisher", weight: 0.8, scope: "domain", home: "https://www.electronicsweekly.com" },
  { id: "ars", name: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/technology-lab", channel: "publisher", weight: 0.9, scope: "broad", home: "https://arstechnica.com" },
  { id: "lidarnews", name: "LIDAR News", url: "https://lidarnews.com/feed/", channel: "publisher", weight: 0.7, scope: "domain", home: "https://lidarnews.com" },
  { id: "batteries", name: "Batteries News", url: "https://batteriesnews.com/feed/", channel: "publisher", weight: 0.7, scope: "domain", home: "https://batteriesnews.com" },
  { id: "energy-storage", name: "Energy-Storage.news", url: "https://www.energy-storage.news/feed/", channel: "publisher", weight: 0.7, scope: "broad", home: "https://www.energy-storage.news" },
  // Company newsrooms & labs
  { id: "nvidia-blog", name: "NVIDIA Blog", url: "https://blogs.nvidia.com/feed/", channel: "company", weight: 1.1, scope: "broad", home: "https://blogs.nvidia.com" },
  { id: "nvidia-dev", name: "NVIDIA Technical Blog", url: "https://developer.nvidia.com/blog/feed", channel: "company", weight: 0.9, scope: "broad", home: "https://developer.nvidia.com/blog" },
  { id: "deepmind", name: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml", channel: "company", weight: 1.2, scope: "broad", home: "https://deepmind.google/discover/blog/" },
  { id: "google-research", name: "Google Research", url: "https://research.google/blog/rss/", channel: "company", weight: 0.9, scope: "broad", home: "https://research.google/blog/" },
  { id: "openai", name: "OpenAI", url: "https://openai.com/news/rss.xml", channel: "company", weight: 1.0, scope: "broad", home: "https://openai.com/news/" },
  { id: "aws-robotics", name: "AWS Robotics Blog", url: "https://aws.amazon.com/blogs/robotics/feed/", channel: "company", weight: 0.8, scope: "domain", home: "https://aws.amazon.com/blogs/robotics/" },
  { id: "waymo", name: "Waymo Blog", url: "https://waymo.com/blog/rss.xml", channel: "company", weight: 1.1, scope: "domain", home: "https://waymo.com/blog/" },
  // Substack & newsletters
  { id: "chipletter", name: "The Chip Letter", url: "https://thechipletter.substack.com/feed", channel: "substack", weight: 1.1, scope: "domain", home: "https://thechipletter.substack.com" },
  { id: "fabricated", name: "Fabricated Knowledge", url: "https://www.fabricatedknowledge.com/feed", channel: "substack", weight: 1.1, scope: "domain", home: "https://www.fabricatedknowledge.com" },
  { id: "asianometry", name: "Asianometry", url: "https://www.asianometry.com/feed", channel: "substack", weight: 1.0, scope: "domain", home: "https://www.asianometry.com" },
  { id: "morethanmoore", name: "More Than Moore", url: "https://morethanmoore.substack.com/feed", channel: "substack", weight: 1.0, scope: "domain", home: "https://morethanmoore.substack.com" },
  { id: "importai", name: "Import AI", url: "https://importai.substack.com/feed", channel: "substack", weight: 1.1, scope: "broad", home: "https://importai.substack.com" },
  { id: "interconnects", name: "Interconnects", url: "https://www.interconnects.ai/feed", channel: "substack", weight: 1.0, scope: "broad", home: "https://www.interconnects.ai" },
  { id: "notboring", name: "Not Boring", url: "https://www.notboring.co/feed", channel: "substack", weight: 1.0, scope: "broad", home: "https://www.notboring.co" },
  { id: "generalrobots", name: "General Robots", url: "https://generalrobots.substack.com/feed", channel: "substack", weight: 1.1, scope: "domain", home: "https://generalrobots.substack.com" },
  { id: "chinatalk", name: "ChinaTalk", url: "https://www.chinatalk.media/feed", channel: "substack", weight: 0.9, scope: "broad", home: "https://www.chinatalk.media" },
  { id: "generalist-news", name: "The Generalist", url: "https://www.generalist.com/feed", channel: "substack", weight: 0.9, scope: "broad", home: "https://www.generalist.com" },
  { id: "bigtech", name: "Big Technology", url: "https://www.bigtechnology.com/feed", channel: "substack", weight: 0.9, scope: "broad", home: "https://www.bigtechnology.com" },
  // VC firms
  { id: "a16z", name: "a16z", url: "https://a16z.substack.com/feed", channel: "vc", weight: 1.2, scope: "broad", home: "https://a16z.com" },
  { id: "sequoia", name: "Sequoia Capital", url: "https://www.sequoiacap.com/feed/", channel: "vc", weight: 1.1, scope: "broad", home: "https://sequoiacap.com" },
  { id: "foundersfund", name: "Founders Fund", url: "https://foundersfund.com/feed/", channel: "vc", weight: 1.0, scope: "broad", home: "https://foundersfund.com" },
  { id: "contrary", name: "Contrary", url: "https://contrary.substack.com/feed", channel: "vc", weight: 1.0, scope: "broad", home: "https://research.contrary.com" },
  { id: "lux", name: "Lux Capital", url: "https://luxcapital.substack.com/feed", channel: "vc", weight: 1.0, scope: "broad", home: "https://www.luxcapital.com" },
  // Research
  { id: "arxiv-ro", name: "arXiv · cs.RO", url: "https://export.arxiv.org/api/query?search_query=cat:cs.RO&sortBy=submittedDate&sortOrder=descending&max_results=40", channel: "arxiv", weight: 0.8, scope: "domain", home: "https://arxiv.org/list/cs.RO/recent", format: "arxiv" },
  { id: "arxiv-ar", name: "arXiv · cs.AR", url: "https://export.arxiv.org/api/query?search_query=cat:cs.AR&sortBy=submittedDate&sortOrder=descending&max_results=30", channel: "arxiv", weight: 0.8, scope: "domain", home: "https://arxiv.org/list/cs.AR/recent", format: "arxiv" },
  // GitHub releases
  { id: "gh-lerobot", name: "GitHub · LeRobot", url: "https://github.com/huggingface/lerobot/releases.atom", channel: "github", weight: 0.8, scope: "domain", home: "https://github.com/huggingface/lerobot" },
  { id: "gh-isaaclab", name: "GitHub · Isaac Lab", url: "https://github.com/isaac-sim/IsaacLab/releases.atom", channel: "github", weight: 0.8, scope: "domain", home: "https://github.com/isaac-sim/IsaacLab" },
  { id: "gh-openpi", name: "GitHub · openpi", url: "https://github.com/Physical-Intelligence/openpi/commits/main.atom", channel: "github", weight: 0.6, scope: "domain", home: "https://github.com/Physical-Intelligence/openpi" },
  // Community
  { id: "hn-robot", name: "Hacker News", url: "https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=40&numericFilters=points%3E15&query=robot", channel: "hn", weight: 0.9, scope: "broad", home: "https://news.ycombinator.com", format: "hn" },
  { id: "hn-humanoid", name: "Hacker News", url: "https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=30&numericFilters=points%3E10&query=humanoid", channel: "hn", weight: 0.9, scope: "broad", home: "https://news.ycombinator.com", format: "hn" },
  { id: "hn-chip", name: "Hacker News", url: "https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=40&numericFilters=points%3E30&query=chip", channel: "hn", weight: 0.9, scope: "broad", home: "https://news.ycombinator.com", format: "hn" },
  { id: "r-robotics", name: "r/robotics", url: "https://www.reddit.com/r/robotics/.rss", channel: "reddit", weight: 0.6, scope: "domain", home: "https://www.reddit.com/r/robotics/" },
  { id: "r-hardware", name: "r/hardware", url: "https://www.reddit.com/r/hardware/.rss", channel: "reddit", weight: 0.6, scope: "broad", home: "https://www.reddit.com/r/hardware/" },
  { id: "r-semis", name: "r/Semiconductors", url: "https://www.reddit.com/r/Semiconductors/.rss", channel: "reddit", weight: 0.6, scope: "domain", home: "https://www.reddit.com/r/Semiconductors/" },
  { id: "r-selfdriving", name: "r/SelfDrivingCars", url: "https://www.reddit.com/r/SelfDrivingCars/.rss", channel: "reddit", weight: 0.6, scope: "domain", home: "https://www.reddit.com/r/SelfDrivingCars/" },
  { id: "r-humanoids", name: "r/humanoidrobots", url: "https://www.reddit.com/r/humanoidrobots/.rss", channel: "reddit", weight: 0.6, scope: "domain", home: "https://www.reddit.com/r/humanoidrobots/" },
  { id: "r-ros", name: "r/ROS", url: "https://www.reddit.com/r/ROS/.rss", channel: "reddit", weight: 0.5, scope: "domain", home: "https://www.reddit.com/r/ROS/" },
  { id: "r-ml", name: "r/MachineLearning", url: "https://www.reddit.com/r/MachineLearning/.rss", channel: "reddit", weight: 0.5, scope: "broad", home: "https://www.reddit.com/r/MachineLearning/" },
  { id: "r-localllama", name: "r/LocalLLaMA", url: "https://www.reddit.com/r/LocalLLaMA/.rss", channel: "reddit", weight: 0.5, scope: "broad", home: "https://www.reddit.com/r/LocalLLaMA/" },
  { id: "r-singularity", name: "r/singularity", url: "https://www.reddit.com/r/singularity/.rss", channel: "reddit", weight: 0.4, scope: "broad", home: "https://www.reddit.com/r/singularity/" },
];

/** Fetched by the box collector (Agent Reach toolchain) and pushed to the archive. Every URL verified 19 Oct 2026. */
export const BOX_SOURCES: Source[] = [
  { id: "semianalysis", name: "SemiAnalysis", url: "https://newsletter.semianalysis.com/feed", channel: "substack", weight: 1.4, scope: "domain", home: "https://newsletter.semianalysis.com", box: true },
  { id: "chipsandcheese", name: "Chips and Cheese", url: "https://chipsandcheese.com/feed/", channel: "substack", weight: 1.0, scope: "domain", home: "https://chipsandcheese.com", box: true },
  { id: "c-greylock", name: "Greylock", url: "https://greylock.com/feed/", channel: "vc", weight: 1.0, scope: "broad", home: "https://greylock.com", box: true },
  { id: "c-kleiner", name: "Kleiner Perkins", url: "https://www.kleinerperkins.com/feed/", channel: "vc", weight: 1.0, scope: "broad", home: "https://www.kleinerperkins.com", box: true },
  { id: "c-yc", name: "Y Combinator", url: "https://www.ycombinator.com/blog/rss/", channel: "vc", weight: 0.9, scope: "broad", home: "https://www.ycombinator.com/blog", box: true },
  { id: "c-index", name: "Index Ventures", url: "https://www.indexventures.com/perspectives/feed", channel: "vc", weight: 0.9, scope: "broad", home: "https://www.indexventures.com/perspectives", box: true },
  { id: "c-airstreet", name: "Air Street Capital", url: "https://press.airstreet.com/feed", channel: "vc", weight: 1.0, scope: "broad", home: "https://press.airstreet.com", box: true },
  { id: "c-expview", name: "Exponential View", url: "https://www.exponentialview.co/feed", channel: "substack", weight: 0.9, scope: "broad", home: "https://www.exponentialview.co", box: true },
  { id: "c-chinai", name: "ChinAI", url: "https://chinai.substack.com/feed", channel: "substack", weight: 0.9, scope: "broad", home: "https://chinai.substack.com", box: true },
  { id: "c-aisup", name: "AI Supremacy", url: "https://www.ai-supremacy.com/feed", channel: "substack", weight: 0.8, scope: "broad", home: "https://www.ai-supremacy.com", box: true },
  { id: "c-constphys", name: "Construction Physics", url: "https://www.construction-physics.com/feed", channel: "substack", weight: 0.9, scope: "broad", home: "https://www.construction-physics.com", box: true },
  { id: "c-latent", name: "Latent Space", url: "https://www.latent.space/feed", channel: "substack", weight: 0.9, scope: "broad", home: "https://www.latent.space", box: true },
  { id: "c-dwarkesh", name: "Dwarkesh Podcast", url: "https://www.dwarkesh.com/feed", channel: "substack", weight: 0.9, scope: "broad", home: "https://www.dwarkesh.com", box: true },
  { id: "c-hyperdim", name: "Hyperdimensional", url: "https://www.hyperdimensional.co/feed", channel: "substack", weight: 0.8, scope: "broad", home: "https://www.hyperdimensional.co", box: true },
  { id: "c-stratechery", name: "Stratechery", url: "https://stratechery.com/feed/", channel: "substack", weight: 1.0, scope: "broad", home: "https://stratechery.com", box: true },
  { id: "c-semieng", name: "Semiconductor Engineering", url: "https://semiengineering.com/feed/", channel: "publisher", weight: 1.0, scope: "domain", home: "https://semiengineering.com", box: true },
  { id: "yt-figure", name: "Figure · YouTube", url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCYlq-KmwPjc1DtsGmthFqSQ", channel: "company", weight: 1.1, scope: "domain", home: "https://www.youtube.com/@figureai", box: true },
  { id: "yt-bd", name: "Boston Dynamics · YouTube", url: "https://www.youtube.com/feeds/videos.xml?channel_id=UC7vVhkEfw4nOGp8TyDk7RcQ", channel: "company", weight: 1.0, scope: "domain", home: "https://www.youtube.com/@BostonDynamics", box: true },
  { id: "yt-unitree", name: "Unitree · YouTube", url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCsMbp4V8oxzHCMdOUP-3oWw", channel: "company", weight: 1.0, scope: "domain", home: "https://www.youtube.com/@unitreerobotics", box: true },
  { id: "yt-1x", name: "1X · YouTube", url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCSCB0UN0Xh4UD9YxtzcjLvg", channel: "company", weight: 1.0, scope: "domain", home: "https://www.youtube.com/@1xtech", box: true },
  { id: "yt-agility", name: "Agility · YouTube", url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCN-StetwWuVYf-MU2_NVj4A", channel: "company", weight: 1.0, scope: "domain", home: "https://www.youtube.com/@agilityrobotics", box: true },
  { id: "yt-pi", name: "Physical Intelligence · YouTube", url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCCVlN4Yra0QOz71FeVHbXhA", channel: "company", weight: 1.1, scope: "domain", home: "https://www.youtube.com/@physicalintelligence", box: true },
  { id: "yt-wayve", name: "Wayve · YouTube", url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCNERNUuB5kAj7rGGfhk0C3A", channel: "company", weight: 1.0, scope: "domain", home: "https://www.youtube.com/@wayve", box: true },
  { id: "yt-waymo", name: "Waymo · YouTube", url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCh5Yo6HN5b2Hco70HosIzZA", channel: "company", weight: 1.0, scope: "domain", home: "https://www.youtube.com/@Waymo", box: true },
  { id: "gh-groot", name: "GitHub · Isaac GR00T", url: "https://github.com/NVIDIA/Isaac-GR00T/releases.atom", channel: "github", weight: 0.8, scope: "domain", home: "https://github.com/NVIDIA/Isaac-GR00T", box: true },
  { id: "gh-mujoco", name: "GitHub · MuJoCo", url: "https://github.com/google-deepmind/mujoco/releases.atom", channel: "github", weight: 0.8, scope: "domain", home: "https://github.com/google-deepmind/mujoco", box: true },
  { id: "gh-ros2", name: "GitHub · ROS 2", url: "https://github.com/ros2/ros2/releases.atom", channel: "github", weight: 0.7, scope: "domain", home: "https://github.com/ros2/ros2", box: true },
  { id: "gh-jetson", name: "GitHub · jetson-containers", url: "https://github.com/dusty-nv/jetson-containers/releases.atom", channel: "github", weight: 0.6, scope: "domain", home: "https://github.com/dusty-nv/jetson-containers", box: true },
];
export const ALL_SOURCES: Source[] = [...SOURCES, ...BOX_SOURCES];
