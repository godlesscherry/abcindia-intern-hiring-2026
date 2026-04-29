import { redirect } from "next/navigation";
import { requireCandidate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { ProfileForm } from "./ProfileForm";

export default async function CandidateProfilePage() {
  const user = await requireCandidate();
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: user.id },
  });
  if (!profile) redirect("/apply");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Your profile"
        description="Update the details we use during evaluation."
      />
      <div className="card card-body">
        <ProfileForm
          initial={{
            fullName: user.fullName,
            phone: profile.phone,
            college: profile.college,
            degree: profile.degree,
            graduationYear: profile.graduationYear,
            githubUrl: profile.githubUrl ?? "",
            linkedinUrl: profile.linkedinUrl ?? "",
            portfolioUrl: profile.portfolioUrl ?? "",
            skills: profile.skills,
            projects: profile.projects,
            priorExperience: profile.priorExperience ?? "",
            whyInternship: profile.whyInternship,
          }}
        />
      </div>
    </div>
  );
}
