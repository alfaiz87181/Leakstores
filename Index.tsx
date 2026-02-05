import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import IntroSplash from "@/components/IntroSplash";
import Navbar from "@/components/Navbar";
import CategorySlider from "@/components/CategorySlider";
import VideoGrid from "@/components/VideoGrid";

const Index = () => {
  const [showIntro, setShowIntro] = useState(() => {
    // Only show intro on first visit
    const hasSeenIntro = sessionStorage.getItem("hasSeenIntro");
    return !hasSeenIntro;
  });
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!showIntro) {
      sessionStorage.setItem("hasSeenIntro", "true");
    }
  }, [showIntro]);

  // Fetch categories
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  // Fetch videos
  const { data: videos = [], isLoading: isLoadingVideos } = useQuery({
    queryKey: ["videos", activeCategory, searchQuery],
    queryFn: async () => {
      let query = supabase
        .from("videos")
        .select(`
          *,
          category:categories(name)
        `)
        .order("created_at", { ascending: false });

      if (activeCategory) {
        query = query.eq("category_id", activeCategory);
      }

      if (searchQuery) {
        query = query.ilike("title", `%${searchQuery}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const handleIntroComplete = () => {
    setShowIntro(false);
    sessionStorage.setItem("hasSeenIntro", "true");
  };

  if (showIntro) {
    return <IntroSplash onComplete={handleIntroComplete} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar onSearch={setSearchQuery} />

      {/* Main content */}
      <main className="pt-28 pb-12 px-4">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Hero section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-4">
              <span className="gradient-text">Premium</span>{" "}
              <span className="text-foreground">Streaming</span>
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Discover the latest exclusive content. Stream your favorites in stunning quality.
            </p>
          </motion.div>

          {/* Category slider */}
          <CategorySlider
            categories={categories}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
          />

          {/* Videos grid */}
          <VideoGrid videos={videos} isLoading={isLoadingVideos} />
        </div>
      </main>
    </div>
  );
};

export default Index;
