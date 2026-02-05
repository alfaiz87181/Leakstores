import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowLeft, Eye, Calendar, MessageCircle } from "lucide-react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/Navbar";
import VideoPlayer from "@/components/VideoPlayer";
import CommentSection from "@/components/CommentSection";
import VideoCard from "@/components/VideoCard";
import LikeButton from "@/components/LikeButton";
import { toast } from "sonner";

const VideoPage = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch video details
  const { data: video, isLoading: isLoadingVideo } = useQuery({
    queryKey: ["video", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("videos")
        .select(`
          *,
          category:categories(id, name)
        `)
        .eq("id", id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  // Fetch comments with profiles
  const { data: comments = [], isLoading: isLoadingComments } = useQuery({
    queryKey: ["comments", id],
    queryFn: async () => {
      const { data: commentsData, error } = await supabase
        .from("comments")
        .select("*")
        .eq("video_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      
      // Fetch profiles for comment authors
      const userIds = [...new Set(commentsData.map(c => c.user_id))];
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url")
        .in("user_id", userIds);
      
      const profilesMap = new Map(profilesData?.map(p => [p.user_id, p]) || []);
      
      return commentsData.map(comment => ({
        ...comment,
        profile: profilesMap.get(comment.user_id) || null
      }));
    },
    enabled: !!id,
  });

  // Fetch suggested videos (same category)
  const { data: suggestedVideos = [] } = useQuery({
    queryKey: ["suggested-videos", video?.category_id, id],
    queryFn: async () => {
      let query = supabase
        .from("videos")
        .select(`
          *,
          category:categories(name)
        `)
        .neq("id", id)
        .limit(4);

      if (video?.category_id) {
        query = query.eq("category_id", video.category_id);
      }

      const { data, error } = await query.order("views", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!video,
  });

  // Increment view count
  const incrementViewMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("videos")
        .update({ views: (video?.views || 0) + 1 })
        .eq("id", id);
      if (error) throw error;
    },
  });

  // Add comment mutation
  const addCommentMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("comments").insert({
        video_id: id,
        user_id: user.id,
        content,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", id] });
      toast.success("Comment added!");
    },
    onError: () => {
      toast.error("Failed to add comment");
    },
  });

  // Delete comment mutation
  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: string) => {
      const { error } = await supabase
        .from("comments")
        .delete()
        .eq("id", commentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", id] });
      toast.success("Comment deleted");
    },
    onError: () => {
      toast.error("Failed to delete comment");
    },
  });

  if (isLoadingVideo) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="pt-28 pb-12 px-4">
          <div className="max-w-7xl mx-auto">
            <div className="aspect-video bg-secondary rounded-2xl shimmer mb-6" />
            <div className="h-8 bg-secondary rounded w-1/2 shimmer mb-4" />
            <div className="h-4 bg-secondary rounded w-1/4 shimmer" />
          </div>
        </main>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="pt-28 pb-12 px-4">
          <div className="max-w-7xl mx-auto text-center">
            <h1 className="text-2xl font-bold text-foreground mb-4">
              Video not found
            </h1>
            <Link to="/" className="text-primary hover:underline">
              Go back to home
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-28 pb-12 px-4">
        <div className="max-w-7xl mx-auto">
          {/* Back link */}
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to videos
          </Link>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Video player */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <VideoPlayer
                  videoUrl={video.video_url}
                  title={video.title}
                  onViewIncrement={() => incrementViewMutation.mutate()}
                />
              </motion.div>

              {/* Video info */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                      {video.title}
                    </h1>
                    {video.category && (
                      <span className="inline-block mt-2 px-3 py-1 rounded-full bg-primary/20 text-primary text-sm">
                        {video.category.name}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 text-muted-foreground text-sm">
                  <span className="flex items-center gap-1">
                    <Eye className="w-4 h-4" />
                    {video.views || 0} views
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {format(new Date(video.created_at), "MMM d, yyyy")}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageCircle className="w-4 h-4" />
                    {comments.length} comments
                  </span>
                </div>

                {/* Like button */}
                <div className="mt-4">
                  <LikeButton
                    videoId={video.id}
                    initialLikesCount={video.likes_count || 0}
                  />
                </div>

                {video.description && (
                  <div className="glass-card rounded-xl p-4">
                    <p className="text-muted-foreground">{video.description}</p>
                  </div>
                )}
              </motion.div>

              {/* Comments */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="glass-card rounded-xl p-6"
              >
                <CommentSection
                  comments={comments}
                  onAddComment={async (content) => {
                    await addCommentMutation.mutateAsync(content);
                  }}
                  onDeleteComment={async (commentId) => {
                    await deleteCommentMutation.mutateAsync(commentId);
                  }}
                  isLoading={isLoadingComments}
                />
              </motion.div>
            </div>

            {/* Sidebar - Suggested videos */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground">
                Suggested Videos
              </h3>
              <div className="space-y-4">
                {suggestedVideos.length > 0 ? (
                  suggestedVideos.map((suggestedVideo, index) => (
                    <VideoCard
                      key={suggestedVideo.id}
                      video={suggestedVideo}
                      index={index}
                    />
                  ))
                ) : (
                  <p className="text-muted-foreground text-sm">
                    No suggested videos available
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default VideoPage;
