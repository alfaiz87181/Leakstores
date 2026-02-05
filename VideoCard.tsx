import { motion } from "framer-motion";
import { Play, Clock, Eye, Heart } from "lucide-react";
import { Link } from "react-router-dom";

interface Video {
  id: string;
  title: string;
  thumbnail_url: string | null;
  duration: number | null;
  views: number | null;
  likes_count?: number | null;
  category?: {
    name: string;
  } | null;
}

interface VideoCardProps {
  video: Video;
  index: number;
}

const formatDuration = (seconds: number | null) => {
  if (!seconds) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const formatViews = (views: number | null) => {
  if (!views) return "0";
  if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M`;
  if (views >= 1000) return `${(views / 1000).toFixed(1)}K`;
  return views.toString();
};

const VideoCard = ({ video, index }: VideoCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.08 }}
    >
      <Link to={`/video/${video.id}`}>
        <div className="video-card group cursor-pointer">
          {/* Thumbnail */}
          <div className="relative aspect-video bg-secondary rounded-xl overflow-hidden">
            {video.thumbnail_url ? (
              <img
                src={video.thumbnail_url}
                alt={video.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-secondary to-muted">
                <Play className="w-12 h-12 text-muted-foreground" />
              </div>
            )}

            {/* Play overlay */}
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <motion.div
                initial={{ scale: 0.8 }}
                whileHover={{ scale: 1 }}
                className="w-16 h-16 rounded-full bg-primary/90 flex items-center justify-center glow-primary"
              >
                <Play className="w-7 h-7 text-primary-foreground fill-current ml-1" />
              </motion.div>
            </div>

            {/* Duration badge */}
            {video.duration && (
              <div className="absolute bottom-2 right-2 px-2 py-1 rounded-md bg-black/80 text-xs text-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatDuration(video.duration)}
              </div>
            )}

            {/* Category badge */}
            {video.category && (
              <div className="absolute top-2 left-2 px-2 py-1 rounded-md bg-primary/80 text-xs text-primary-foreground font-medium">
                {video.category.name}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="mt-3 space-y-1">
            <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
              {video.title}
            </h3>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Eye className="w-4 h-4" />
                {formatViews(video.views)} views
              </span>
              <span className="flex items-center gap-1">
                <Heart className="w-4 h-4" />
                {formatViews(video.likes_count)} likes
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default VideoCard;
