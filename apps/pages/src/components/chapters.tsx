import { Button } from "@tilli.dev/ui-atoms/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@tilli.dev/ui-atoms/card";
import { Book, ChefHat, Palette } from "lucide-react";
import type { LucideIcon } from "lucide-react/types";
import { motion, type Variants } from "motion/react";

interface ChapterData {
  title: string;
  description: string;
  content: string;
  icon: LucideIcon;
  href: string;
  buttonText: string;
}

const Chapter: React.FC<ChapterData> = ({
  title,
  description,
  content,
  icon: Icon,
  href,
  buttonText,
}) => {
  return (
    <Card className="min-h-64 w-full" key={title}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {<Icon className="size-4" />}
          <h2>{title}</h2>
        </CardTitle>
        <CardDescription className="min-h-[2lh]">{description}</CardDescription>
      </CardHeader>
      <CardContent className="min-h-32">{content}</CardContent>
      <CardFooter>
        <a className="w-full" href={`${import.meta.env.BASE_URL}${href}`}>
          <Button className="w-full">{buttonText}</Button>
        </a>
      </CardFooter>
    </Card>
  );
};

const cards: ChapterData[] = [
  {
    title: "Storybook",
    description:
      "Once upon a time, there was a button. Then there were hundreds.",
    content:
      "We wrote down everything they could do. It read less like a manual and more like a fable.",
    icon: Book,
    href: "storybook/",
    buttonText: "read along",
  },
  {
    title: "Recipes",
    description: "We threw them at each other at very high speeds.",
    content:
      "At first they were just atoms. And then something extraordinary happened.",
    icon: ChefHat,
    href: "recipes/",
    buttonText: "take a peek",
  },
  {
    title: "Design system",
    description: "Someone had to write down the rules, right?",
    content:
      "The playground was built for the humans. This one is for the machines.",
    icon: Palette,
    href: "design-system/",
    buttonText: "steal a glance",
  },
];
export const Chapters: React.FC = () => {
  return (
    <motion.div
      className="grid w-full grid-cols-1 gap-4 md:max-w-2xl md:grid-cols-2 2xl:max-w-6xl 2xl:grid-cols-3"
      variants={variants}
      initial="hidden"
      animate="visible"
      exit="hidden"
    >
      {cards.map((card) => (
        <motion.div key={card.title} variants={chapterVariants}>
          <Chapter {...card} />
        </motion.div>
      ))}
    </motion.div>
  );
};

const variants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { delayChildren: 0.8, staggerChildren: 0.2 },
  },
};

const chapterVariants: Variants = {
  hidden: { opacity: 0, translateY: 8 },
  visible: { opacity: 1, translateY: 0 },
};
