 import { useState, useEffect } from "react";
 import { Heart } from "lucide-react";
 import { motion } from "framer-motion";
 import { supabase } from "@/integrations/supabase/client";
 import { useAuth } from "@/hooks/useAuth";
 import { Button } from "@/components/ui/button";
 import { toast } from "sonner";
 
 interface LikeButtonProps {
   videoId: string;
   initialLikesCount: number;
 }
 
 const LikeButton = ({ videoId, initialLikesCount }: LikeButtonProps) => {
   const { user } = useAuth();
   const [isLiked, setIsLiked] = useState(false);
   const [likesCount, setLikesCount] = useState(initialLikesCount);
   const [isLoading, setIsLoading] = useState(false);
 
   // Check if user has already liked
   useEffect(() => {
     const checkLikeStatus = async () => {
       if (!user) return;
       
       const { data } = await supabase
         .from("likes")
         .select("id")
         .eq("video_id", videoId)
         .eq("user_id", user.id)
         .maybeSingle();
       
       setIsLiked(!!data);
     };
 
     checkLikeStatus();
   }, [user, videoId]);
 
   const handleLike = async () => {
     if (!user) {
       toast.error("Please sign in to like videos");
       return;
     }
 
     setIsLoading(true);
 
     try {
       if (isLiked) {
         // Unlike
         const { error } = await supabase
           .from("likes")
           .delete()
           .eq("video_id", videoId)
           .eq("user_id", user.id);
 
         if (error) throw error;
         setIsLiked(false);
         setLikesCount((prev) => Math.max(0, prev - 1));
         toast.success("Like removed");
       } else {
         // Like
         const { error } = await supabase.from("likes").insert({
           video_id: videoId,
           user_id: user.id,
         });
 
         if (error) throw error;
         setIsLiked(true);
         setLikesCount((prev) => prev + 1);
         toast.success("Video liked!");
       }
     } catch (error) {
       console.error("Like error:", error);
       toast.error("Failed to update like");
     } finally {
       setIsLoading(false);
     }
   };
 
   return (
     <Button
       variant="ghost"
       size="sm"
       onClick={handleLike}
       disabled={isLoading}
       className={`flex items-center gap-2 transition-all ${
         isLiked
           ? "text-destructive hover:text-destructive/80"
           : "text-muted-foreground hover:text-foreground"
       }`}
     >
       <motion.div
         animate={isLiked ? { scale: [1, 1.3, 1] } : { scale: 1 }}
         transition={{ duration: 0.3 }}
       >
         <Heart
           className={`w-5 h-5 ${isLiked ? "fill-current" : ""}`}
         />
       </motion.div>
       <span className="font-medium">{likesCount}</span>
     </Button>
   );
 };
 
 export default LikeButton;