// ============================================================================
//  UNIVERSITY OF SRI JAYEWARDENEPURA (USJ) — OFFICIAL CLUBS & PROJECTS SEEDER
//  File: backend/src/utils/seedData.js
// ============================================================================
//  Usage (from /backend folder after importing database/schema.sql):
//      npm run seed
//
//  Seeds realistic USJ students, club leaders, admin, 6 official categories,
//  18 authentic University of Sri Jayewardenepura clubs & societies (with
//  Faculty scope, Instagram/LinkedIn/WhatsApp & Join Form links), committee
//  rosters, memberships, join requests, invitations, 6 skill-matched campus
//  projects, upcoming USJ events, feed posts, comments, reviews, and chats.
//
//  ALL DEMO ACCOUNTS PASSWORD:  Password123!
// ============================================================================

require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/db');

const DEMO_PASSWORD = 'Password123!';

async function seed() {
    console.log('🌱 Seeding UniTalent USJ (unitalent-club-project-matching) with official USJ societies...');
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    // 1. Official USJ Categories
    const categories = [
        [1, 'Leadership & Community Service', 'leadership-community', 'Service, youth leadership, international exchange, and public speaking societies.', 'heart', '#937AFF'],
        [2, 'Tech, Science & Innovation', 'tech-science-innovation', 'Engineering, computing, statistics, mathematics, robotics, and hackathons.', 'cpu', '#6E56CF'],
        [3, 'Media, Arts & Culture', 'media-arts-culture', 'Official media coverage, photography, performing arts, culture, and astronomy.', 'palette', '#FF5353'],
        [4, 'Environment & Sustainability', 'environment-sustainability', 'Eco-friendly initiatives, plastic reduction, wildlife conservation, and nature trails.', 'compass', '#10B981'],
        [5, 'Faculty-Specific Associations', 'faculty-associations', 'Faculty students’ unions and academic departmental societies across FAS, FMSC, FHSS, FMS, FHS, FOE & FOT.', 'book', '#38BDF8'],
        [6, 'Sports & Recreation', 'sports-recreation', 'Campus athletics, indoor games, adventure trekking, and inter-university sports.', 'trophy', '#F59E0B'],
    ];
    for (const c of categories) {
        await db.query(
            `INSERT INTO categories (id, name, slug, description, icon, accent)
             VALUES (?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE name = VALUES(name), slug = VALUES(slug), description = VALUES(description), icon = VALUES(icon), accent = VALUES(accent)`,
            c
        );
    }

    // 2. Seed Users (Students, Mentors, Club Leaders, Admin)
    const users = [
        {
            full_name: 'Admin USJ',
            email: 'admin@sjp.ac.lk',
            role: 'admin',
            student_index: 'ADM/001',
            faculty: 'Faculty of Applied Sciences (FAS)',
            department: 'Student Affairs & Societies Office',
            year_of_study: 'Staff',
            headline: 'Platform Administrator • University of Sri Jayewardenepura',
            bio: 'Overseeing student societies, club verification, and cross-faculty project collaboration across USJ.',
            skills: ['Management', 'Governance', 'Community Building'],
            interests: ['Student Success', 'Innovation'],
            availability: 'mentor_available',
        },
        {
            full_name: 'Irindu Perera',
            email: 'irindu@sjp.ac.lk',
            role: 'student',
            student_index: 'AS/2024/101',
            faculty: 'Faculty of Applied Sciences (FAS)',
            department: 'Computer Science',
            year_of_study: '2nd Year',
            headline: 'Full-Stack Developer • HTML5, JavaScript, Node.js & MySQL',
            bio: 'Passionate about building campus web platforms that solve real student challenges. Active contributor in SCS and IEEE CS hackathons.',
            skills: ['JavaScript', 'Node.js', 'MySQL', 'UI/UX', 'Bootstrap'],
            interests: ['Web Development', 'Hackathons', 'Open Source'],
            availability: 'open_to_join',
        },
        {
            full_name: 'Hashan Silva',
            email: 'hashan@sjp.ac.lk',
            role: 'student',
            student_index: 'AS/2024/102',
            faculty: 'Faculty of Applied Sciences (FAS)',
            department: 'Computer Science',
            year_of_study: '2nd Year',
            headline: 'Backend Architect & Security Explorer • USJ',
            bio: 'Focused on API security, relational database design, and cloud deployment. Happy to mentor juniors on Express.js & MySQL.',
            skills: ['Node.js', 'MySQL', 'Cybersecurity', 'Docker', 'Python'],
            interests: ['Security', 'Cloud', 'Robotics'],
            availability: 'mentor_available',
        },
        {
            full_name: 'Amiru Fernando',
            email: 'amiru@sjp.ac.lk',
            role: 'student',
            student_index: 'AS/2024/103',
            faculty: 'Faculty of Applied Sciences (FAS)',
            department: 'Computer Science',
            year_of_study: '2nd Year',
            headline: 'UI/UX Designer & Visual Storyteller • J’pura Flames Contributor',
            bio: 'Crafting bold, responsive web interfaces with CSS3 & Bootstrap alongside event photography and campus journalism.',
            skills: ['UI/UX', 'Figma', 'JavaScript', 'Photography', 'Video Editing'],
            interests: ['Design Systems', 'Photography', 'Media'],
            availability: 'open_to_join',
        },
        {
            full_name: 'Kavindi Jayasinghe',
            email: 'kavindi@sjp.ac.lk',
            role: 'club_leader',
            student_index: 'AS/2022/014',
            faculty: 'Faculty of Applied Sciences (FAS)',
            department: 'Computer Science',
            year_of_study: '4th Year',
            headline: 'President • Society of Computer Science (SCS) & RACUSJ Director',
            bio: 'Leading J’pura’s computing and youth leadership initiatives. Ask me about hackathons, leadership tracks, or software internships.',
            skills: ['Leadership', 'JavaScript', 'Public Speaking', 'Event Planning', 'Python'],
            interests: ['Mentorship', 'Tech Events', 'Community Service'],
            availability: 'mentor_available',
        },
        {
            full_name: 'Tharindu Bandara',
            email: 'tharindu@sjp.ac.lk',
            role: 'club_leader',
            student_index: 'EN/2023/022',
            faculty: 'Faculty of Engineering (FOE)',
            department: 'Electrical & Electronic Engineering',
            year_of_study: '3rd Year',
            headline: 'Chair • IEEE Student Branch of USJ & Robotics Society Lead',
            bio: 'Building autonomous robots, IEEE WIE/CS tech summits, and interdisciplinary hardware projects across FOE, FOT, and FAS.',
            skills: ['Robotics', 'Arduino', 'C++', 'IoT', 'Leadership'],
            interests: ['Hardware', 'IEEE', 'Competitions'],
            availability: 'mentor_available',
        },
        {
            full_name: 'Nethmi Wickramasinghe',
            email: 'nethmi@sjp.ac.lk',
            role: 'club_leader',
            student_index: 'FHSS/2023/045',
            faculty: 'Faculty of Humanities & Social Sciences (FHSS)',
            department: 'Mass Communication',
            year_of_study: '3rd Year',
            headline: 'Editor-in-Chief • J’pura Flames & SJP ZeroPlastic Coordinator',
            bio: 'Capturing iconic University of Sri Jayewardenepura moments through photography, journalism, and campus-wide sustainability drives.',
            skills: ['Photography', 'Video Editing', 'Graphic Design', 'Marketing', 'Content Writing'],
            interests: ['Journalism', 'Sustainability', 'Arts'],
            availability: 'mentor_available',
        },
        {
            full_name: 'Sahan Rathnayake',
            email: 'sahan@sjp.ac.lk',
            role: 'student',
            student_index: 'MC/2025/088',
            faculty: 'Faculty of Management Studies & Commerce (FMSC)',
            department: 'Entrepreneurship',
            year_of_study: '1st Year',
            headline: '1st Year FMSC Undergraduate • AIESEC & Gavel Enthusiast',
            bio: 'Eager to grow in public speaking, global leadership, marketing strategy, and collaborate with tech teammates on campus startups.',
            skills: ['Marketing', 'Public Speaking', 'Content Writing', 'Leadership'],
            interests: ['Startups', 'Exchange Programs', 'Finance'],
            availability: 'seeking_mentorship',
        },
    ];

    const userIds = {};
    for (const u of users) {
        await db.query(
            `INSERT IGNORE INTO users
             (full_name, email, password_hash, role, student_index, faculty, department, year_of_study, headline, bio, skills, interests, availability, is_verified, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)`,
            [
                u.full_name, u.email, passwordHash, u.role, u.student_index, u.faculty,
                u.department, u.year_of_study, u.headline, u.bio,
                JSON.stringify(u.skills), JSON.stringify(u.interests), u.availability,
            ]
        );
        const [found] = await db.query('SELECT id FROM users WHERE email = ?', [u.email]);
        userIds[u.email] = found[0].id;
    }

    // 3. Seed 18 Authentic University of Sri Jayewardenepura (USJ) Clubs & Societies
    const clubs = [
        // ---- CATEGORY 1: Leadership & Community Service ----
        {
            name: 'Rotaract Club of University of Sri Jayewardenepura (RACUSJ)',
            tagline: 'Service above self through flagship community impact and professional development.',
            description: 'One of the most active student organizations at USJ, RACUSJ delivers high-impact avenues across Community Service, Professional Development, Club Service, and International Service—empowering undergraduates to lead nationwide social change.',
            mission: 'Develop ethical young leaders through impactful service projects and global fellowship.',
            category_id: 1,
            leader_email: 'kavindi@sjp.ac.lk',
            faculty_scope: 'All Faculties',
            location: 'Sumangala Building, Student Center',
            meeting_schedule: 'Every Wednesday, 4:30 PM',
            contact_email: 'racusj@sjp.ac.lk',
            social_instagram: 'https://instagram.com/racusj',
            social_linkedin: 'https://linkedin.com/company/racusj',
            social_whatsapp: 'https://chat.whatsapp.com/racusj-community',
            social_website: 'https://racusj.org',
            join_form_url: 'https://forms.gle/racusj-membership',
            needed_skills: ['Leadership', 'Event Planning', 'Public Speaking', 'Marketing'],
            membership_type: 'application_required',
            cover_image_url: '/images/clubs/club-racusj.jpg',
            is_featured: 1,
        },
        {
            name: 'AIESEC in University of Sri Jayewardenepura',
            tagline: 'Activate youth leadership through international exchanges and global volunteering.',
            description: 'Part of the world’s largest youth-run network, AIESEC in USJ connects students with cross-cultural Global Volunteer, Global Talent, and Global Teacher exchanges while developing hands-on leadership inside local committee portfolios.',
            mission: 'Achieve peace and fulfillment of humankind’s potential by placing confidence in youth.',
            category_id: 1,
            leader_email: 'kavindi@sjp.ac.lk',
            faculty_scope: 'All Faculties',
            location: 'Soratha Building, FMSC Courtyard',
            meeting_schedule: 'Every Tuesday, 5:00 PM',
            contact_email: 'aiesec.usj@sjp.ac.lk',
            social_instagram: 'https://instagram.com/aiesecinusj',
            social_linkedin: 'https://linkedin.com/company/aiesec-usj',
            social_whatsapp: 'https://chat.whatsapp.com/aiesec-usj-intake',
            social_website: 'https://aiesec.lk',
            join_form_url: 'https://forms.gle/aiesec-usj-join',
            needed_skills: ['Leadership', 'Marketing', 'Public Speaking', 'Event Planning'],
            membership_type: 'application_required',
            cover_image_url: '/images/clubs/club-aiesec.jpg',
            is_featured: 1,
        },
        {
            name: 'Leo Club of University of Sri Jayewardenepura',
            tagline: 'Youth wing of Lions Clubs International championing social welfare and service.',
            description: 'Uniting compassionate undergraduates dedicated to humanitarian outreach, health camps, youth empowerment, environmental conservation, and community leadership projects across Sri Lanka.',
            mission: 'Provide youth with opportunities for personal growth through active community service.',
            category_id: 1,
            leader_email: 'nethmi@sjp.ac.lk',
            faculty_scope: 'All Faculties',
            location: 'Student Union Hall, Gangodawila',
            meeting_schedule: 'Every Thursday, 4:00 PM',
            contact_email: 'leoclub.usj@sjp.ac.lk',
            social_instagram: 'https://instagram.com/leoclubusj',
            social_linkedin: 'https://linkedin.com/company/leo-club-usj',
            social_whatsapp: 'https://chat.whatsapp.com/leo-usj-volunteers',
            join_form_url: 'https://forms.gle/leo-usj-apply',
            needed_skills: ['Leadership', 'Event Planning', 'Content Writing', 'Marketing'],
            membership_type: 'open',
            cover_image_url: '/images/clubs/club-leo.jpg',
            is_featured: 0,
        },
        {
            name: 'Gavel Club of USJ',
            tagline: 'Master confident public speaking, impromptu eloquence, and leadership.',
            description: 'Affiliated with the Toastmasters educational model, the Gavel Club of USJ offers a supportive weekly forum where undergraduates sharpen prepared speeches, table topics, evaluations, and executive communication skills.',
            mission: 'Empower every J’pura student to become a fearless communicator and articulate leader.',
            category_id: 1,
            leader_email: 'kavindi@sjp.ac.lk',
            faculty_scope: 'All Faculties',
            location: 'Science Auditorium, FAS',
            meeting_schedule: 'Every Wednesday, 5:15 PM',
            contact_email: 'gavel.usj@sjp.ac.lk',
            social_instagram: 'https://instagram.com/gavelusj',
            social_linkedin: 'https://linkedin.com/company/gavel-club-usj',
            social_whatsapp: 'https://chat.whatsapp.com/gavel-usj-meetings',
            join_form_url: 'https://forms.gle/gavel-usj-register',
            needed_skills: ['Public Speaking', 'Leadership', 'Content Writing'],
            membership_type: 'open',
            cover_image_url: '/images/usj/usj-convocation.jpg',
            is_featured: 0,
        },

        // ---- CATEGORY 2: Tech, Science & Innovation ----
        {
            name: 'IEEE Student Branch of University of Sri Jayewardenepura',
            tagline: 'Advancing engineering, computing, and innovation with CS & WIE chapters.',
            description: 'The premier technical professional body at USJ, home to the IEEE Computer Society (CS) Student Branch Chapter and IEEE Women in Engineering (WIE) Affinity Group. Hosts national hackathons, tech summits, research workshops, and industry networking.',
            mission: 'Advance technology for humanity through hands-on engineering excellence and inclusive leadership.',
            category_id: 2,
            leader_email: 'tharindu@sjp.ac.lk',
            faculty_scope: 'FAS, FOE & FOT',
            location: 'Engineering Complex & FAS Computing Wing',
            meeting_schedule: 'Every Thursday, 5:00 PM',
            contact_email: 'ieee.usj@sjp.ac.lk',
            social_instagram: 'https://instagram.com/ieeeusj',
            social_linkedin: 'https://linkedin.com/company/ieee-sb-usj',
            social_whatsapp: 'https://chat.whatsapp.com/ieee-usj-sb',
            social_website: 'https://ieee.sjp.ac.lk',
            join_form_url: 'https://forms.gle/ieee-usj-membership',
            needed_skills: ['JavaScript', 'Node.js', 'Python', 'Cybersecurity', 'IoT'],
            membership_type: 'application_required',
            cover_image_url: '/images/clubs/club-ieee.jpg',
            is_featured: 1,
        },
        {
            name: 'Society of Computer Science (SCS) — USJ',
            tagline: 'The flagship Computer Science student community of the Faculty of Applied Sciences.',
            description: 'Representing Computer Science undergraduates in FAS, SCS bridges academia and the software industry through full-stack coding bootcamps, J’pura CodeFest hackathons, open-source project sprints, and senior-to-fresher tech mentorship.',
            mission: 'Inspire software craftsmanship, research curiosity, and peer collaboration across USJ.',
            category_id: 2,
            leader_email: 'kavindi@sjp.ac.lk',
            faculty_scope: 'Faculty of Applied Sciences (FAS)',
            location: 'Department of Computer Science, FAS Lab L2',
            meeting_schedule: 'Every Thursday, 4:30 PM',
            contact_email: 'scs@sjp.ac.lk',
            social_instagram: 'https://instagram.com/scs.usj',
            social_linkedin: 'https://linkedin.com/company/scs-usj',
            social_whatsapp: 'https://chat.whatsapp.com/scs-usj-devs',
            join_form_url: 'https://forms.gle/scs-usj-join',
            needed_skills: ['JavaScript', 'Node.js', 'MySQL', 'UI/UX', 'Bootstrap'],
            membership_type: 'open',
            cover_image_url: '/images/clubs/club-scs.jpg',
            is_featured: 1,
        },
        {
            name: 'Statistics Society (StatSoc) — USJ',
            tagline: 'Exploring statistical modeling, data science, and quantitative research.',
            description: 'The official student society of the Department of Statistics (FAS), organizing data analytics competitions, R/Python workshops, statistical consulting clinics, and industry career panels with leading analytics professionals.',
            mission: 'Champion data-driven thinking and applied statistical excellence among undergraduates.',
            category_id: 2,
            leader_email: 'kavindi@sjp.ac.lk',
            faculty_scope: 'Faculty of Applied Sciences (FAS)',
            location: 'Department of Statistics, FAS Block B',
            meeting_schedule: 'Every Tuesday, 4:15 PM',
            contact_email: 'statsoc@sjp.ac.lk',
            social_linkedin: 'https://linkedin.com/company/statsoc-usj',
            social_whatsapp: 'https://chat.whatsapp.com/statsoc-usj',
            join_form_url: 'https://forms.gle/statsoc-usj-join',
            needed_skills: ['Python', 'MySQL', 'Research', 'Data Analysis'],
            membership_type: 'open',
            cover_image_url: '/images/clubs/club-statsoc.jpg',
            is_featured: 0,
        },
        {
            name: 'Mathematics Society — USJ',
            tagline: 'Celebrating pure and applied mathematics, problem solving, and logic.',
            description: 'Dedicated to Mathematics students in the Faculty of Applied Sciences, hosting inter-university math olympiads, LaTeX & computational math seminars, and undergraduate research symposiums.',
            mission: 'Cultivate analytical rigor and collaborative mathematical discovery at USJ.',
            category_id: 2,
            leader_email: 'tharindu@sjp.ac.lk',
            faculty_scope: 'Faculty of Applied Sciences (FAS)',
            location: 'Department of Mathematics, FAS Hall 04',
            meeting_schedule: 'Every Monday, 4:00 PM',
            contact_email: 'mathsoc@sjp.ac.lk',
            social_linkedin: 'https://linkedin.com/company/mathsoc-usj',
            social_whatsapp: 'https://chat.whatsapp.com/mathsoc-usj',
            needed_skills: ['Python', 'Research', 'Public Speaking'],
            membership_type: 'open',
            cover_image_url: '/images/clubs/club-mathsoc.jpg',
            is_featured: 0,
        },
        {
            name: 'USJ Robotics & Innovation Society',
            tagline: 'Hands-on robotics, embedded IoT prototypes, and national hackathon squads.',
            description: 'Bringing together makers from Engineering, Technology, and Applied Sciences to design autonomous rovers, smart campus IoT hardware, PCB prototypes, and compete in national robotics tournaments.',
            mission: 'Turn bold hardware and automation concepts into competition-ready prototypes.',
            category_id: 2,
            leader_email: 'tharindu@sjp.ac.lk',
            faculty_scope: 'FOE, FOT & FAS',
            location: 'Faculty of Engineering, Maker Lab 204',
            meeting_schedule: 'Every Friday, 4:30 PM',
            contact_email: 'robotics.usj@sjp.ac.lk',
            social_instagram: 'https://instagram.com/usjrobotics',
            social_linkedin: 'https://linkedin.com/company/usj-robotics',
            social_whatsapp: 'https://chat.whatsapp.com/usj-robotics-lab',
            join_form_url: 'https://forms.gle/usj-robotics-apply',
            needed_skills: ['Robotics', 'Arduino', 'C++', 'IoT', 'JavaScript'],
            membership_type: 'open',
            cover_image_url: '/images/clubs/club-innovation.jpg',
            is_featured: 0,
        },

        // ---- CATEGORY 3: Media, Arts & Culture ----
        {
            name: 'J’pura Flames — Official Media Unit',
            tagline: 'The official voice and lens of the University of Sri Jayewardenepura.',
            description: 'USJ’s premier university-wide media unit delivering official photography, cinematography, live streaming, graphic design, announcing, and investigative student journalism for convocations, concerts, sports, and tech summits.',
            mission: 'Chronicle campus life with creative excellence, journalistic integrity, and visual brilliance.',
            category_id: 3,
            leader_email: 'nethmi@sjp.ac.lk',
            faculty_scope: 'All Faculties',
            location: 'Sumangala Building, Media Studio B',
            meeting_schedule: 'Every Friday, 3:30 PM',
            contact_email: 'flames@sjp.ac.lk',
            social_instagram: 'https://instagram.com/jpuraflames',
            social_linkedin: 'https://linkedin.com/company/jpura-flames',
            social_whatsapp: 'https://chat.whatsapp.com/jpura-flames-crew',
            social_website: 'https://jpuraflames.com',
            join_form_url: 'https://forms.gle/jpura-flames-intake',
            needed_skills: ['Photography', 'Video Editing', 'Graphic Design', 'Content Writing', 'UI/UX'],
            membership_type: 'application_required',
            cover_image_url: '/images/clubs/club-flames.jpg',
            is_featured: 1,
        },
        {
            name: 'USJ Arts Circle & Cultural Society',
            tagline: 'Celebrating music, dance, drama, literature, and campus theatre.',
            description: 'A vibrant home for vocalists, traditional and modern dancers, stage actors, scriptwriters, and musicians producing annual cultural festivals, stage plays, and acoustic evenings across Gangodawila.',
            mission: 'Preserve Sri Lankan cultural heritage while nurturing fearless contemporary artistic expression.',
            category_id: 3,
            leader_email: 'nethmi@sjp.ac.lk',
            faculty_scope: 'All Faculties',
            location: 'Bandaranayake Hall & Open Air Theatre',
            meeting_schedule: 'Every Tuesday, 4:30 PM',
            contact_email: 'artscircle@sjp.ac.lk',
            social_instagram: 'https://instagram.com/usjartscircle',
            social_whatsapp: 'https://chat.whatsapp.com/usj-arts-circle',
            join_form_url: 'https://forms.gle/usj-arts-circle',
            needed_skills: ['Event Planning', 'Photography', 'Graphic Design', 'Public Speaking'],
            membership_type: 'open',
            cover_image_url: '/images/clubs/club-arts.jpg',
            is_featured: 0,
        },
        {
            name: 'J’pura Astronomy Club',
            tagline: 'Exploring the night sky through observation camps, astrophotography, and astrophysics.',
            description: 'Uniting skywatchers and space-science enthusiasts from every faculty for rooftop telescope sessions, dark-sky observation expeditions, astrophotography workshops, and public outreach nights.',
            mission: 'Spark wonder for astronomy and space exploration across the USJ community.',
            category_id: 3,
            leader_email: 'tharindu@sjp.ac.lk',
            faculty_scope: 'All Faculties',
            location: 'FAS Rooftop Observatory & Physics Block',
            meeting_schedule: 'Alternate Fridays, 6:00 PM',
            contact_email: 'astronomy.usj@sjp.ac.lk',
            social_instagram: 'https://instagram.com/jpuraastronomy',
            social_linkedin: 'https://linkedin.com/company/jpura-astronomy',
            social_whatsapp: 'https://chat.whatsapp.com/jpura-astronomy',
            needed_skills: ['Photography', 'Research', 'Event Planning', 'Graphic Design'],
            membership_type: 'open',
            cover_image_url: '/images/clubs/club-astronomy.png',
            is_featured: 0,
        },

        // ---- CATEGORY 4: Environment & Sustainability ----
        {
            name: 'SJP ZeroPlastic',
            tagline: 'Driving a plastic-free campus through eco-innovation and green action.',
            description: 'The official ZeroPlastic chapter at USJ leading campus-wide single-use plastic reduction drives, upcycling workshops, eco-brick installations, sustainability audits, and national awareness campaigns.',
            mission: 'Build a zero-plastic, environmentally conscious university ecosystem led by student action.',
            category_id: 4,
            leader_email: 'nethmi@sjp.ac.lk',
            faculty_scope: 'All Faculties',
            location: 'Green Pavilion, Near Science Garden',
            meeting_schedule: 'Every Saturday, 9:00 AM',
            contact_email: 'zeroplastic.usj@sjp.ac.lk',
            social_instagram: 'https://instagram.com/sjpzeroplastic',
            social_linkedin: 'https://linkedin.com/company/sjp-zeroplastic',
            social_whatsapp: 'https://chat.whatsapp.com/sjp-zeroplastic',
            join_form_url: 'https://forms.gle/sjp-zeroplastic-volunteer',
            needed_skills: ['Event Planning', 'Marketing', 'Leadership', 'Graphic Design'],
            membership_type: 'open',
            cover_image_url: '/images/clubs/club-zeroplastic.jpg',
            is_featured: 1,
        },
        {
            name: 'USJ Wildlife & Nature Conservation Society',
            tagline: 'Field expeditions, biodiversity research, hiking trails, and conservation.',
            description: 'Connecting nature lovers, wildlife photographers, and forestry/zoology students for rainforest field trips, coastal cleanups, bird-watching walks, and conservation advocacy projects.',
            mission: 'Protect Sri Lanka’s rich natural heritage through student fieldwork and awareness.',
            category_id: 4,
            leader_email: 'nethmi@sjp.ac.lk',
            faculty_scope: 'All Faculties',
            location: 'Department of Zoology & Forestry Courtyard',
            meeting_schedule: 'Every Thursday, 3:45 PM',
            contact_email: 'wildlife.usj@sjp.ac.lk',
            social_instagram: 'https://instagram.com/usjwildlife',
            social_whatsapp: 'https://chat.whatsapp.com/usj-wildlife-nature',
            join_form_url: 'https://forms.gle/usj-wildlife-join',
            needed_skills: ['Photography', 'Research', 'Event Planning', 'Content Writing'],
            membership_type: 'open',
            cover_image_url: '/images/clubs/club-wildlife.jpg',
            is_featured: 0,
        },

        // ---- CATEGORY 5: Faculty-Specific Associations ----
        {
            name: 'Association of Applied Sciences (FAS)',
            tagline: 'Uniting Physics, Chemistry, Botany, Zoology, Polymer & FAS departmental circles.',
            description: 'The central academic association of the Faculty of Applied Sciences (FAS), coordinating cross-departmental symposiums, laboratory exhibitions, freshman orientation, and subject societies spanning Physics, Chemistry, Botany, Zoology, and Polymer Science.',
            mission: 'Strengthen scientific community, academic mentorship, and research collaboration across FAS.',
            category_id: 5,
            leader_email: 'kavindi@sjp.ac.lk',
            faculty_scope: 'Faculty of Applied Sciences (FAS)',
            location: 'Applied Sciences Faculty Complex, Auditorium A',
            meeting_schedule: 'Every Monday, 4:30 PM',
            contact_email: 'fas.association@sjp.ac.lk',
            social_linkedin: 'https://linkedin.com/company/fas-usj',
            social_whatsapp: 'https://chat.whatsapp.com/fas-usj-societies',
            join_form_url: 'https://forms.gle/fas-association-join',
            needed_skills: ['Research', 'Event Planning', 'Leadership', 'Public Speaking'],
            membership_type: 'open',
            cover_image_url: '/images/usj/usj-computer-lab.jpg',
            is_featured: 0,
        },
        {
            name: 'Management & Commerce Societies Collective (FMSC)',
            tagline: 'Hub for Management, Marketing, Accounting, Finance & Business Economics societies.',
            description: 'Connecting flagship departmental associations within the Faculty of Management Studies and Commerce (FMSC)—including Marketing, Accounting, Finance, Business Economics, and Entrepreneurship—for case-study competitions, corporate expos, and career fairs.',
            mission: 'Bridge classroom business theory with Sri Lanka’s corporate and startup ecosystems.',
            category_id: 5,
            leader_email: 'kavindi@sjp.ac.lk',
            faculty_scope: 'Faculty of Management Studies & Commerce (FMSC)',
            location: 'Soratha Building, FMSC Innovation Lounge',
            meeting_schedule: 'Every Tuesday, 4:00 PM',
            contact_email: 'fmsc.societies@sjp.ac.lk',
            social_instagram: 'https://instagram.com/fmsc.usj',
            social_linkedin: 'https://linkedin.com/company/fmsc-usj',
            social_whatsapp: 'https://chat.whatsapp.com/fmsc-usj-hub',
            join_form_url: 'https://forms.gle/fmsc-societies-join',
            needed_skills: ['Marketing', 'Public Speaking', 'Leadership', 'Content Writing'],
            membership_type: 'application_required',
            cover_image_url: '/images/clubs/club-fmsc.jpg',
            is_featured: 0,
        },
        {
            name: 'Faculty Students’ Unions & Subject Societies (FHSS • FMS • FHS • FOE • FOT)',
            tagline: 'Academic societies across Humanities, Medicine, Allied Health, Engineering & Technology.',
            description: 'A unified cross-faculty portal spotlighting departmental student associations and unions across the Faculty of Humanities & Social Sciences (FHSS), Faculty of Medical Sciences (FMS), Faculty of Allied Health Sciences (FHS), Faculty of Engineering (FOE), and Faculty of Technology (FOT).',
            mission: 'Foster interdisciplinary dialogue, student welfare, and subject-level collaboration university-wide.',
            category_id: 5,
            leader_email: 'tharindu@sjp.ac.lk',
            faculty_scope: 'FHSS, FMS, FHS, FOE & FOT',
            location: 'Inter-Faculty Student Complex, USJ',
            meeting_schedule: 'Every Wednesday, 4:00 PM',
            contact_email: 'interfaculty@sjp.ac.lk',
            social_whatsapp: 'https://chat.whatsapp.com/usj-faculty-societies',
            join_form_url: 'https://forms.gle/usj-faculty-societies',
            needed_skills: ['Leadership', 'Event Planning', 'Public Speaking', 'Research'],
            membership_type: 'open',
            cover_image_url: '/images/usj/usj-convocation.jpg',
            is_featured: 0,
        },

        // ---- CATEGORY 6: Sports & Recreation ----
        {
            name: 'USJ Sports Council & Adventure Club',
            tagline: 'Inter-university athletics, chess, e-sports, and campus trekking.',
            description: 'Bringing together varsity athletes, recreational players, chess strategists, e-sports squads, and weekend hikers to represent the University of Sri Jayewardenepura in national tournaments and outdoor adventures.',
            mission: 'Promote fitness, teamwork, and sportsmanship across every USJ faculty.',
            category_id: 6,
            leader_email: 'tharindu@sjp.ac.lk',
            faculty_scope: 'All Faculties',
            location: 'USJ Gymnasium & Main Playground',
            meeting_schedule: 'Every Friday, 5:00 PM',
            contact_email: 'sports.usj@sjp.ac.lk',
            social_instagram: 'https://instagram.com/usjsports',
            social_whatsapp: 'https://chat.whatsapp.com/usj-sports-adventure',
            join_form_url: 'https://forms.gle/usj-sports-join',
            needed_skills: ['Leadership', 'Event Planning', 'Photography'],
            membership_type: 'open',
            cover_image_url: '/images/clubs/club-sports.jpg',
            is_featured: 0,
        },
    ];

    const clubIds = {};
    for (const c of clubs) {
        await db.query(
            `INSERT IGNORE INTO clubs
             (name, tagline, description, mission, category_id, leader_id, faculty_scope, location, meeting_schedule,
              contact_email, social_instagram, social_linkedin, social_whatsapp, social_website, join_form_url,
              needed_skills, membership_type, cover_image_url, is_featured, is_approved, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)`,
            [
                c.name, c.tagline, c.description, c.mission, c.category_id,
                userIds[c.leader_email], c.faculty_scope, c.location, c.meeting_schedule,
                c.contact_email, c.social_instagram || null, c.social_linkedin || null,
                c.social_whatsapp || null, c.social_website || null, c.join_form_url || null,
                JSON.stringify(c.needed_skills), c.membership_type,
                c.cover_image_url, c.is_featured,
            ]
        );
        const [found] = await db.query('SELECT id FROM clubs WHERE name = ?', [c.name]);
        clubIds[c.name] = found[0].id;
    }

    // 4. Seed Memberships (LinkedIn-style club involvement on student profiles)
    const memberships = [
        ['kavindi@sjp.ac.lk', 'Society of Computer Science (SCS) — USJ', 'leader', 'President'],
        ['kavindi@sjp.ac.lk', 'Rotaract Club of University of Sri Jayewardenepura (RACUSJ)', 'leader', 'Professional Development Director'],
        ['kavindi@sjp.ac.lk', 'AIESEC in University of Sri Jayewardenepura', 'leader', 'Local Committee VP'],
        ['kavindi@sjp.ac.lk', 'Gavel Club of USJ', 'leader', 'President'],
        ['kavindi@sjp.ac.lk', 'Statistics Society (StatSoc) — USJ', 'leader', 'Advisor'],
        ['kavindi@sjp.ac.lk', 'Association of Applied Sciences (FAS)', 'leader', 'Committee Lead'],
        ['kavindi@sjp.ac.lk', 'Management & Commerce Societies Collective (FMSC)', 'leader', 'Coordinator'],
        ['irindu@sjp.ac.lk', 'Society of Computer Science (SCS) — USJ', 'committee', 'Web & Platform Lead'],
        ['irindu@sjp.ac.lk', 'IEEE Student Branch of University of Sri Jayewardenepura', 'member', 'CS Chapter Member'],
        ['irindu@sjp.ac.lk', 'Rotaract Club of University of Sri Jayewardenepura (RACUSJ)', 'member', 'IT Coordinator'],
        ['hashan@sjp.ac.lk', 'Society of Computer Science (SCS) — USJ', 'committee', 'Secretary & Security Lead'],
        ['hashan@sjp.ac.lk', 'IEEE Student Branch of University of Sri Jayewardenepura', 'committee', 'Webmaster'],
        ['hashan@sjp.ac.lk', 'USJ Robotics & Innovation Society', 'member', 'Embedded Systems Dev'],
        ['amiru@sjp.ac.lk', 'Society of Computer Science (SCS) — USJ', 'member', 'UI Designer'],
        ['amiru@sjp.ac.lk', 'J’pura Flames — Official Media Unit', 'committee', 'Visual Design Lead'],
        ['amiru@sjp.ac.lk', 'J’pura Astronomy Club', 'member', 'Astrophotographer'],
        ['tharindu@sjp.ac.lk', 'IEEE Student Branch of University of Sri Jayewardenepura', 'leader', 'Branch Chair'],
        ['tharindu@sjp.ac.lk', 'USJ Robotics & Innovation Society', 'leader', 'President'],
        ['tharindu@sjp.ac.lk', 'Mathematics Society — USJ', 'leader', 'Coordinator'],
        ['tharindu@sjp.ac.lk', 'J’pura Astronomy Club', 'leader', 'President'],
        ['tharindu@sjp.ac.lk', 'Faculty Students’ Unions & Subject Societies (FHSS • FMS • FHS • FOE • FOT)', 'leader', 'FOE Representative'],
        ['tharindu@sjp.ac.lk', 'USJ Sports Council & Adventure Club', 'leader', 'Captain'],
        ['nethmi@sjp.ac.lk', 'J’pura Flames — Official Media Unit', 'leader', 'Editor-in-Chief'],
        ['nethmi@sjp.ac.lk', 'SJP ZeroPlastic', 'leader', 'President'],
        ['nethmi@sjp.ac.lk', 'Leo Club of University of Sri Jayewardenepura', 'leader', 'President'],
        ['nethmi@sjp.ac.lk', 'USJ Arts Circle & Cultural Society', 'leader', 'Director'],
        ['nethmi@sjp.ac.lk', 'USJ Wildlife & Nature Conservation Society', 'leader', 'Coordinator'],
        ['sahan@sjp.ac.lk', 'Management & Commerce Societies Collective (FMSC)', 'member', 'Marketing Fellow'],
        ['sahan@sjp.ac.lk', 'Gavel Club of USJ', 'member', 'Speaker'],
        ['sahan@sjp.ac.lk', 'SJP ZeroPlastic', 'member', 'Green Ambassador'],
    ];
    for (const [email, clubName, role, title] of memberships) {
        if (!clubIds[clubName]) continue;
        await db.query(
            `INSERT IGNORE INTO memberships (user_id, club_id, club_role, position_title, status)
             VALUES (?, ?, ?, ?, 'active')`,
            [userIds[email], clubIds[clubName], role, title]
        );
    }

    // Recompute exact member counts
    await db.query(`
        UPDATE clubs c
        SET c.member_count = (SELECT COUNT(*) FROM memberships m WHERE m.club_id = c.id AND m.status = 'active')
    `);

    // 5. Seed Committee Members
    const [[existingComm]] = await db.query('SELECT COUNT(*) AS c FROM committee_members');
    if (existingComm.c === 0) {
        const commData = [
            [clubIds['Society of Computer Science (SCS) — USJ'], userIds['kavindi@sjp.ac.lk'], 'Kavindi Jayasinghe', 'President', 'kavindi@sjp.ac.lk', 'Computer Science', '4th Year', 'Driving vision, industry partnerships, and SCS mentorship initiatives.', 1],
            [clubIds['Society of Computer Science (SCS) — USJ'], userIds['irindu@sjp.ac.lk'], 'Irindu Perera', 'Web & Platform Lead', 'irindu@sjp.ac.lk', 'Computer Science', '2nd Year', 'Architecting official SCS web portals and hackathon platforms.', 2],
            [clubIds['Society of Computer Science (SCS) — USJ'], userIds['hashan@sjp.ac.lk'], 'Hashan Silva', 'Secretary & Security Lead', 'hashan@sjp.ac.lk', 'Computer Science', '2nd Year', 'Coordinating technical workshops, documentation, and cybersecurity tracks.', 3],
            [clubIds['Society of Computer Science (SCS) — USJ'], userIds['amiru@sjp.ac.lk'], 'Amiru Fernando', 'Creative & UI Director', 'amiru@sjp.ac.lk', 'Computer Science', '2nd Year', 'Leading brand identity, motion graphics, and design reviews.', 4],
            [clubIds['IEEE Student Branch of University of Sri Jayewardenepura'], userIds['tharindu@sjp.ac.lk'], 'Tharindu Bandara', 'Student Branch Chair', 'tharindu@sjp.ac.lk', 'Electrical & Electronic Engineering', '3rd Year', 'Coordinating IEEE CS, WIE chapters, and inter-university technical summits.', 1],
            [clubIds['IEEE Student Branch of University of Sri Jayewardenepura'], userIds['hashan@sjp.ac.lk'], 'Hashan Silva', 'Webmaster & CS Lead', 'hashan@sjp.ac.lk', 'Computer Science', '2nd Year', 'Managing IEEE digital portals and coding sprint infrastructure.', 2],
            [clubIds['J’pura Flames — Official Media Unit'], userIds['nethmi@sjp.ac.lk'], 'Nethmi Wickramasinghe', 'Editor-in-Chief', 'nethmi@sjp.ac.lk', 'Mass Communication', '3rd Year', 'Editorial direction and major university event media coverage.', 1],
            [clubIds['J’pura Flames — Official Media Unit'], userIds['amiru@sjp.ac.lk'], 'Amiru Fernando', 'Visual Design Lead', 'amiru@sjp.ac.lk', 'Computer Science', '2nd Year', 'Post-production, digital storytelling, and event photo curation.', 2],
            [clubIds['Rotaract Club of University of Sri Jayewardenepura (RACUSJ)'], userIds['kavindi@sjp.ac.lk'], 'Kavindi Jayasinghe', 'Professional Development Director', 'kavindi@sjp.ac.lk', 'Computer Science', '4th Year', 'Organizing career workshops and leadership bootcamps for USJ students.', 1],
            [clubIds['SJP ZeroPlastic'], userIds['nethmi@sjp.ac.lk'], 'Nethmi Wickramasinghe', 'President', 'nethmi@sjp.ac.lk', 'Mass Communication', '3rd Year', 'Spearheading plastic-free campus awareness and eco-drives.', 1],
        ];
        for (const row of commData) {
            await db.query(
                `INSERT INTO committee_members (club_id, user_id, full_name, role_title, email, department, year_of_study, bio, display_order)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                row
            );
        }
    }

    // 6. Seed Pending Join Request & Pending Club Invitation
    const [[existingJr]] = await db.query('SELECT COUNT(*) AS c FROM join_requests');
    if (existingJr.c === 0) {
        await db.query(
            `INSERT INTO join_requests (user_id, club_id, message, preferred_team, status)
             VALUES (?, ?, 'Hi! I am a 1st-year FMSC student eager to contribute to marketing and outreach for RACUSJ projects.', 'Public Relations & Marketing', 'pending')`,
            [userIds['sahan@sjp.ac.lk'], clubIds['Rotaract Club of University of Sri Jayewardenepura (RACUSJ)']]
        );
    }
    const [[existingInv]] = await db.query('SELECT COUNT(*) AS c FROM invitations');
    if (existingInv.c === 0) {
        const exp = new Date(Date.now() + 14 * 86400000);
        await db.query(
            `INSERT INTO invitations (club_id, invited_user_id, invited_by, suggested_role, message, expires_at)
             VALUES (?, ?, ?, 'Robotics Telemetry Developer', 'Hi Irindu! We loved your JavaScript + Node.js work in SCS and would love you to help build our live robot telemetry dashboard.', ?)`,
            [clubIds['USJ Robotics & Innovation Society'], userIds['irindu@sjp.ac.lk'], userIds['tharindu@sjp.ac.lk'], exp]
        );
    }

    // 7. Seed Social Feed Posts
    const [[existingPosts]] = await db.query('SELECT COUNT(*) AS c FROM posts');
    if (existingPosts.c === 0) {
        const posts = [
            [userIds['kavindi@sjp.ac.lk'], clubIds['Society of Computer Science (SCS) — USJ'], '🚀 J’pura CodeFest 2027 Registrations Open!', 'Excited to announce that SCS & IEEE CS are co-hosting our flagship 24-hour full-stack hackathon in January! Whether you are a 1st-year FAS student or a senior engineer, drop a comment if you need teammates.', 'announcement', 'hackathon,scs,ieee,usj', 14],
            [userIds['sahan@sjp.ac.lk'], null, 'How do I pick my first university clubs at USJ as a 1st-year?', 'Hello seniors! I am a 1st-year FMSC student interested in leadership, public speaking, and collaborating on tech projects. Would you recommend starting with RACUSJ, AIESEC, or Gavel Club first?', 'question', 'mentorship,freshers,usj', 9],
            [userIds['tharindu@sjp.ac.lk'], clubIds['IEEE Student Branch of University of Sri Jayewardenepura'], 'IEEE WIE & Robotics Lab Showcase Hit Record Attendance! 🤖', 'Over 180 undergraduates from FOE, FOT, and FAS joined our autonomous rover demo and Women in Engineering tech panel. Huge thanks to every volunteer who made this happen!', 'achievement', 'ieee,robotics,wie', 21],
            [userIds['nethmi@sjp.ac.lk'], clubIds['J’pura Flames — Official Media Unit'], 'Idea: Cross-Society Eco & Campus Storytelling Series with SJP ZeroPlastic', 'What if J’pura Flames partnered with SJP ZeroPlastic, Wildlife Society, and Arts Circle to publish a monthly digital feature celebrating sustainable campus life?', 'idea', 'media,sustainability,flames', 16],
        ];
        for (const p of posts) {
            await db.query(
                `INSERT INTO posts (user_id, club_id, title, content, post_type, tags, like_count, comment_count)
                 VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
                p
            );
        }
        const [[qPost]] = await db.query("SELECT id FROM posts WHERE post_type = 'question' LIMIT 1");
        if (qPost) {
            await db.query(
                `INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)`,
                [qPost.id, userIds['kavindi@sjp.ac.lk'], 'Start with Gavel Club for confidence + one service club like RACUSJ or AIESEC! Also check the Projects tab to team up with FAS developers on startup ideas.']
            );
            await db.query(
                `INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)`,
                [qPost.id, userIds['hashan@sjp.ac.lk'], 'Definitely explore the FMSC Collective alongside SCS or IEEE open workshops—cross-faculty teams always stand out in competitions!']
            );
            await db.query('UPDATE posts SET comment_count = 2 WHERE id = ?', [qPost.id]);
        }
    }

    // 8. Seed Upcoming Official USJ Club Events
    const [[existingEvents]] = await db.query('SELECT COUNT(*) AS c FROM events');
    if (existingEvents.c === 0) {
        const events = [
            [clubIds['Society of Computer Science (SCS) — USJ'], userIds['kavindi@sjp.ac.lk'], 'Full-Stack JavaScript, Node.js & Secure MySQL Bootcamp', 'Hands-on technical bootcamp covering HTML5/Bootstrap 5 responsive design, Express REST APIs, JWT/bcrypt authentication, and parameterized MySQL queries.', new Date(Date.now() + 7 * 86400000), 'FAS Computing Lab L2', 'hybrid', 'Workshop', 120, 48],
            [clubIds['IEEE Student Branch of University of Sri Jayewardenepura'], userIds['tharindu@sjp.ac.lk'], 'IEEE Xtreme & Autonomous Robotics Kickoff', 'Joint session by IEEE CS, IEEE WIE, and USJ Robotics Society featuring algorithm challenges, Arduino starter kits, and team formation.', new Date(Date.now() + 11 * 86400000), 'FOE Auditorium & Maker Lab 204', 'in_person', 'Hackathon', 150, 74],
            [clubIds['J’pura Flames — Official Media Unit'], userIds['nethmi@sjp.ac.lk'], 'Golden Hour Gangodawila Photowalk & Media Lab', 'Capture campus architecture and student life around USJ followed by an editorial review and color-grading session with senior Flames photographers.', new Date(Date.now() + 15 * 86400000), 'Sumangala Courtyard', 'in_person', 'Meetup', 60, 39],
            [clubIds['Rotaract Club of University of Sri Jayewardenepura (RACUSJ)'], userIds['kavindi@sjp.ac.lk'], 'RACUSJ x Gavel: Leadership & Public Speaking Summit', 'Interactive career-readiness and communication seminar featuring alumni leaders, impromptu table topics, and networking across all faculties.', new Date(Date.now() + 19 * 86400000), 'Science Auditorium, USJ', 'in_person', 'Conference', 200, 92],
            [clubIds['SJP ZeroPlastic'], userIds['nethmi@sjp.ac.lk'], 'ZeroPlastic Campus Clean-Up & Eco-Innovation Challenge', 'Join fellow green ambassadors for a zero-waste campus audit and pitch sustainable alternatives for university canteens.', new Date(Date.now() + 23 * 86400000), 'Green Pavilion, USJ', 'in_person', 'Community', 100, 56],
        ];
        for (const e of events) {
            await db.query(
                `INSERT INTO events (club_id, created_by, title, description, event_date, location, event_mode, category, capacity, rsvp_count)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                e
            );
        }
    }

    // 9. Seed Club Reviews / Student Ideas
    const [[existingReviews]] = await db.query('SELECT COUNT(*) AS c FROM club_reviews');
    if (existingReviews.c === 0) {
        await db.query(
            `INSERT INTO club_reviews (club_id, user_id, rating, idea_title, comment)
             VALUES (?, ?, 5, 'Super welcoming tech mentorship', 'SCS is the best place in FAS to sharpen your JavaScript, Node.js, and MySQL skills. Seniors genuinely review PRs and guide juniors for internships!')`,
            [clubIds['Society of Computer Science (SCS) — USJ'], userIds['irindu@sjp.ac.lk']]
        );
        await db.query(
            `INSERT INTO club_reviews (club_id, user_id, rating, idea_title, comment)
             VALUES (?, ?, 5, 'Weekly open code-review hours', 'Adding a 30-minute open office hour before lab assessments would make SCS even more helpful for 1st-year students!')`,
            [clubIds['Society of Computer Science (SCS) — USJ'], userIds['hashan@sjp.ac.lk']]
        );
        await db.query(
            `INSERT INTO club_reviews (club_id, user_id, rating, idea_title, comment)
             VALUES (?, ?, 5, 'Life-changing leadership projects', 'RACUSJ gave me the confidence to organize a nationwide community drive and meet lifelong friends from every faculty at J’pura.')`,
            [clubIds['Rotaract Club of University of Sri Jayewardenepura (RACUSJ)'], userIds['sahan@sjp.ac.lk']]
        );
    }

    // 10. Seed Direct Mentorship Chat Messages
    const [[existingMsgs]] = await db.query('SELECT COUNT(*) AS c FROM messages');
    if (existingMsgs.c === 0) {
        await db.query(
            `INSERT INTO messages (sender_id, receiver_id, club_id, body, is_read) VALUES
             (?, ?, ?, 'Hi Kavindi! I am a 2nd-year FAS student building a campus web project with friends. Any tips on applying for SCS tech committee roles?', 1),
             (?, ?, ?, 'Hey Irindu! Great to hear that. Share your projects and skills on your UniTalent profile — happy to review your work anytime!', 1),
             (?, ?, ?, 'Hi Irindu, welcome to the SCS mentorship thread! Let me know if you want feedback on API architecture or database design.', 0)`,
            [
                userIds['irindu@sjp.ac.lk'], userIds['kavindi@sjp.ac.lk'], clubIds['Society of Computer Science (SCS) — USJ'],
                userIds['kavindi@sjp.ac.lk'], userIds['irindu@sjp.ac.lk'], clubIds['Society of Computer Science (SCS) — USJ'],
                userIds['hashan@sjp.ac.lk'], userIds['irindu@sjp.ac.lk'], clubIds['Society of Computer Science (SCS) — USJ'],
            ]
        );
    }

    // 11. Seed Skill-Matched USJ Campus & Club Projects (UniTalent Core Feature)
    const [[existingProjects]] = await db.query('SELECT COUNT(*) AS c FROM projects');
    if (existingProjects.c === 0) {
        const projectsData = [
            {
                title: 'Smart USJ Lecture Hall & Bus Tracker',
                summary: 'Real-time timetable availability and shuttle schedule web app for Gangodawila students.',
                description: 'Building a responsive HTML5/Bootstrap web app backed by Node.js and MySQL that helps USJ undergraduates find open study halls, check shuttle schedules, and receive exam room updates in real time.',
                club_id: clubIds['Society of Computer Science (SCS) — USJ'],
                owner_email: 'kavindi@sjp.ac.lk',
                category: 'Web Development',
                required_skills: ['JavaScript', 'Node.js', 'MySQL', 'UI/UX', 'Bootstrap'],
                team_size: 5,
                status: 'recruiting',
                deadline: '2027-03-15',
                repo_url: 'https://github.com/unitalent-usj/smart-campus-tracker',
                members: [
                    ['kavindi@sjp.ac.lk', 'Project Lead'],
                    ['irindu@sjp.ac.lk', 'Frontend Developer'],
                ],
            },
            {
                title: 'IEEE Autonomous Obstacle-Avoiding Campus Rover',
                summary: 'Sensor-driven robotics rover with live web telemetry for inter-university finals.',
                description: 'Interdisciplinary hardware + software project under IEEE Student Branch & USJ Robotics Society featuring Arduino ultrasonic mapping, PID line following, and a Node.js live telemetry dashboard.',
                club_id: clubIds['IEEE Student Branch of University of Sri Jayewardenepura'],
                owner_email: 'tharindu@sjp.ac.lk',
                category: 'Robotics & IoT',
                required_skills: ['Arduino', 'C++', 'Robotics', 'IoT', 'JavaScript'],
                team_size: 4,
                status: 'recruiting',
                deadline: '2027-02-28',
                repo_url: 'https://github.com/unitalent-usj/ieee-autonomous-rover',
                members: [
                    ['tharindu@sjp.ac.lk', 'Hardware Lead'],
                    ['hashan@sjp.ac.lk', 'Telemetry & Security'],
                ],
            },
            {
                title: 'J’pura Flames Interactive Annual Digital Magazine',
                summary: 'Cross-faculty multimedia showcase featuring campus photography, stories, and arts.',
                description: 'Curating an interactive web magazine produced by J’pura Flames combining high-resolution campus photography, short editorial films, and clean CSS storytelling highlighting all USJ societies.',
                club_id: clubIds['J’pura Flames — Official Media Unit'],
                owner_email: 'nethmi@sjp.ac.lk',
                category: 'Design & Media',
                required_skills: ['Photography', 'UI/UX', 'Figma', 'Graphic Design', 'Video Editing'],
                team_size: 4,
                status: 'recruiting',
                deadline: '2027-04-01',
                repo_url: null,
                members: [
                    ['nethmi@sjp.ac.lk', 'Editor-in-Chief'],
                    ['amiru@sjp.ac.lk', 'Visual Designer'],
                ],
            },
            {
                title: 'SJP ZeroPlastic Waste-Audit & Eco-Map Portal',
                summary: 'Interactive campus map tracking refill stations, recycling bins, and plastic-free pledges.',
                description: 'Collaborating between SJP ZeroPlastic and FAS developers to visualize campus water refill stations, track plastic reduction milestones, and mobilize eco-volunteers across all faculties.',
                club_id: clubIds['SJP ZeroPlastic'],
                owner_email: 'nethmi@sjp.ac.lk',
                category: 'Community Impact',
                required_skills: ['JavaScript', 'UI/UX', 'Marketing', 'Event Planning', 'Bootstrap'],
                team_size: 5,
                status: 'recruiting',
                deadline: '2027-03-22',
                repo_url: 'https://github.com/unitalent-usj/sjp-zeroplastic-map',
                members: [
                    ['nethmi@sjp.ac.lk', 'Sustainability Lead'],
                    ['sahan@sjp.ac.lk', 'Outreach Coordinator'],
                ],
            },
            {
                title: 'FMSC x AIESEC Student Startup Pitch & Exchange Hub',
                summary: 'Matching FMSC founders with developers, marketers, and global exchange mentors.',
                description: 'Launching an undergraduate incubator portal connecting Management & Commerce entrepreneurs with FAS/FOE builders to refine pitch decks and prepare for national startup challenges.',
                club_id: clubIds['Management & Commerce Societies Collective (FMSC)'],
                owner_email: 'sahan@sjp.ac.lk',
                category: 'Startup & Business',
                required_skills: ['Marketing', 'Public Speaking', 'UI/UX', 'JavaScript', 'Content Writing'],
                team_size: 5,
                status: 'recruiting',
                deadline: '2027-03-28',
                repo_url: null,
                members: [
                    ['sahan@sjp.ac.lk', 'Product & Pitch Lead'],
                ],
            },
            {
                title: 'SCS Open-Source Cybersecurity & StatSoc Data Sandbox',
                summary: 'Hands-on OWASP security & Python data labs built for FAS undergraduates.',
                description: 'Creating practical student-led challenges covering SQL injection defense, bcrypt hashing, JWT security, and statistical data visualization for weekly SCS & StatSoc study jams.',
                club_id: clubIds['Statistics Society (StatSoc) — USJ'],
                owner_email: 'hashan@sjp.ac.lk',
                category: 'Cybersecurity & AI',
                required_skills: ['Cybersecurity', 'Node.js', 'MySQL', 'Docker', 'Python'],
                team_size: 4,
                status: 'in_progress',
                deadline: '2027-05-10',
                repo_url: 'https://github.com/unitalent-usj/fas-security-data-lab',
                members: [
                    ['hashan@sjp.ac.lk', 'Security Architect'],
                    ['irindu@sjp.ac.lk', 'Web Portal Contributor'],
                ],
            },
        ];

        for (const proj of projectsData) {
            const [res] = await db.query(
                `INSERT INTO projects
                 (title, summary, description, club_id, owner_id, category, required_skills, team_size, current_members, status, deadline, repo_url)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    proj.title,
                    proj.summary,
                    proj.description,
                    proj.club_id,
                    userIds[proj.owner_email],
                    proj.category,
                    JSON.stringify(proj.required_skills),
                    proj.team_size,
                    proj.members.length,
                    proj.status,
                    proj.deadline,
                    proj.repo_url,
                ]
            );
            for (const [mEmail, mRole] of proj.members) {
                await db.query(
                    `INSERT IGNORE INTO project_members (project_id, user_id, role_in_project) VALUES (?, ?, ?)`,
                    [res.insertId, userIds[mEmail], mRole]
                );
            }
        }
    }

    console.log('');
    console.log('✅ Seeding complete! (6 USJ categories, 18 official USJ clubs & societies, 6 skill-matched projects)');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`   Password for ALL demo accounts: ${DEMO_PASSWORD}`);
    console.log('   Student:     irindu@sjp.ac.lk');
    console.log('   Student:     hashan@sjp.ac.lk  (mentor)');
    console.log('   Student:     amiru@sjp.ac.lk');
    console.log('   Student:     sahan@sjp.ac.lk   (FMSC 1st Year)');
    console.log('   Club Leader: kavindi@sjp.ac.lk (SCS / RACUSJ / AIESEC / Gavel)');
    console.log('   Club Leader: tharindu@sjp.ac.lk (IEEE / Robotics / Astronomy)');
    console.log('   Club Leader: nethmi@sjp.ac.lk  (J’pura Flames / SJP ZeroPlastic / Leo)');
    console.log('   Admin:       admin@sjp.ac.lk');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    process.exit(0);
}

seed().catch((err) => {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
});
