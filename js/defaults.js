'use strict';
// GymTrack · Αρχικά δεδομένα: πρόγραμμα, τρόφιμα, λίστα σούπερ μάρκετ, οδηγός διατροφής
// (Τα αρχεία φορτώνονται με τη σειρά του index.html· μοιράζονται τις ίδιες μεταβλητές.)

// Μυϊκές ομάδες (με τη σειρά που εμφανίζονται)
const GROUPS = ['Αερόβιο', 'Στήθος', 'Πλάτη', 'Ώμοι', 'Πόδια', 'Χέρια', 'Κοιλιακοί', 'Άλλο'];

// 100 συνηθισμένες ασκήσεις (οι 50 πρώτες από 27/11, 50 νέες από 23/12). kind: weight = κιλά × επαναλήψεις, reps = μόνο επαναλήψεις
// (με το βάρος του σώματος), time = δευτερόλεπτα, cardio = λεπτά. sets/reps: προτεινόμενα για αρχή.
// Τα id των 7 πρώτων ασκήσεων του αρχικού προγράμματος μένουν ίδια, για να κρατιέται το ιστορικό.
const EXERCISES = [
  // Αερόβιο
  { id: 'warmup', group: 'Αερόβιο', name: 'Ζέσταμα (διάδρομος ή ποδήλατο)', kind: 'cardio', sets: 1, reps: 8, tip: '5–10 λεπτά σε άνετο ρυθμό, μέχρι να ζεσταθείς και να ιδρώσεις λίγο.' },
  { id: 'treadmill', group: 'Αερόβιο', name: 'Διάδρομος (περπάτημα / τρέξιμο)', kind: 'cardio', sets: 1, reps: 20, tip: 'Γρήγορο περπάτημα με λίγη κλίση καίει πολύ χωρίς να κουράζει τα γόνατα.' },
  { id: 'bike', group: 'Αερόβιο', name: 'Στατικό ποδήλατο', kind: 'cardio', sets: 1, reps: 20, tip: 'Σέλα στο ύψος του γοφού. Σταθερός ρυθμός που σε αφήνει να μιλάς.' },
  { id: 'elliptical', group: 'Αερόβιο', name: 'Ελλειπτικό', kind: 'cardio', sets: 1, reps: 20, tip: 'Χωρίς κραδασμούς στα γόνατα. Σπρώχνε και τράβα με τα χέρια.' },
  { id: 'rower', group: 'Αερόβιο', name: 'Κωπηλατικό μηχάνημα', kind: 'cardio', sets: 1, reps: 10, tip: 'Η δύναμη βγαίνει από τα πόδια: πρώτα πόδια, μετά κορμός, μετά χέρια.' },
  { id: 'stairs', group: 'Αερόβιο', name: 'Σκάλα (stair climber)', kind: 'cardio', sets: 1, reps: 15, tip: 'Όρθιος χωρίς να ακουμπάς βάρος στις χειρολαβές. Ρυθμός που σε αφήνει να μιλάς.' },
  { id: 'incline-walk', group: 'Αερόβιο', name: 'Περπάτημα σε ανηφόρα', kind: 'cardio', sets: 1, reps: 25, tip: 'Διάδρομος με κλίση 8–12% και γρήγορο περπάτημα. Μην κρατιέσαι από τις χειρολαβές.' },
  { id: 'jumprope', group: 'Αερόβιο', name: 'Σχοινάκι', kind: 'cardio', sets: 1, reps: 5, tip: 'Μικρά αναπηδήματα στις μύτες, οι καρποί γυρίζουν το σχοινί. Ξεκίνα με διαλείμματα.' },
  { id: 'assault-bike', group: 'Αερόβιο', name: 'Ποδήλατο με χέρια (air bike)', kind: 'cardio', sets: 1, reps: 10, tip: 'Σπρώχνεις και τραβάς τα χερούλια μαζί με το πεδάλι. Καλό για σύντομα, έντονα διαστήματα.' },
  // Στήθος
  { id: 'chest', group: 'Στήθος', name: 'Πιέσεις στήθους (chest press)', kind: 'weight', sets: 3, reps: 10, tip: 'Μηχάνημα ή αλτήρες. Ωμοπλάτες κολλημένες πίσω, σπρώχνεις ελεγχόμενα και επιστρέφεις αργά.' },
  { id: 'bench', group: 'Στήθος', name: 'Πάγκος με μπάρα (bench press)', kind: 'weight', sets: 3, reps: 8, tip: 'Πόδια στο πάτωμα, ωμοπλάτες σφιχτές. Η μπάρα κατεβαίνει στο κάτω στήθος. Με βοηθό όταν ανεβαίνεις βάρος.' },
  { id: 'db-bench', group: 'Στήθος', name: 'Πιέσεις με αλτήρες (επίπεδος πάγκος)', kind: 'weight', sets: 3, reps: 10, tip: 'Οι αλτήρες κατεβαίνουν δίπλα στο στήθος με αγκώνες σε γωνία 45°, όχι ανοιχτούς.' },
  { id: 'incline-db', group: 'Στήθος', name: 'Κεκλιμένες πιέσεις με αλτήρες', kind: 'weight', sets: 3, reps: 10, tip: 'Πάγκος στις 30°. Δουλεύει το πάνω στήθος.' },
  { id: 'fly', group: 'Στήθος', name: 'Πεταλούδα (pec deck)', kind: 'weight', sets: 3, reps: 12, tip: 'Αγκώνες ελαφρώς λυγισμένοι, φέρνεις τα χέρια μπροστά σαν αγκαλιά και σφίγγεις.' },
  { id: 'cable-cross', group: 'Στήθος', name: 'Σταυρωτές τροχαλίες (cable crossover)', kind: 'weight', sets: 3, reps: 12, tip: 'Ένα βήμα μπροστά από τις τροχαλίες, φέρνεις τις λαβές μπροστά και λίγο κάτω, σαν αγκαλιά.' },
  { id: 'pushup', group: 'Στήθος', name: 'Κάμψεις (push-ups)', kind: 'reps', sets: 3, reps: 10, tip: 'Σώμα ευθεία σαν σανίδα. Αν είναι δύσκολες, κάν\' τες με τα γόνατα κάτω ή σε πάγκο.' },
  { id: 'dips', group: 'Στήθος', name: 'Βυθίσεις (dips)', kind: 'reps', sets: 3, reps: 8, tip: 'Κατεβαίνεις μέχρι ο ώμος να φτάσει στο ύψος του αγκώνα. Υπάρχει και μηχάνημα με υποβοήθηση.' },
  { id: 'incline-bench', group: 'Στήθος', name: 'Κεκλιμένος πάγκος με μπάρα', kind: 'weight', sets: 3, reps: 8, tip: 'Πάγκος στις 30°. Η μπάρα κατεβαίνει στο πάνω στήθος, ωμοπλάτες σφιχτές.' },
  { id: 'decline-bench', group: 'Στήθος', name: 'Αρνητικός πάγκος (decline press)', kind: 'weight', sets: 3, reps: 10, tip: 'Πόδια κλειδωμένα στα στηρίγματα. Η μπάρα κατεβαίνει στο κάτω στήθος. Δουλεύει το κάτω στήθος.' },
  { id: 'smith-bench', group: 'Στήθος', name: 'Πάγκος στο Smith', kind: 'weight', sets: 3, reps: 10, tip: 'Η μπάρα κινείται σε ράγες, άρα πιο ασφαλές χωρίς βοηθό. Ίδια τεχνική με τον κανονικό πάγκο.' },
  { id: 'db-fly', group: 'Στήθος', name: 'Ανοίγματα με αλτήρες (dumbbell fly)', kind: 'weight', sets: 3, reps: 12, tip: 'Ξαπλωτός, αγκώνες ελαφρώς λυγισμένοι. Ανοίγεις μέχρι να τεντώσει το στήθος, όχι πιο χαμηλά.' },
  { id: 'incline-press-m', group: 'Στήθος', name: 'Κεκλιμένες πιέσεις σε μηχάνημα', kind: 'weight', sets: 3, reps: 10, tip: 'Πλάτη κολλητά στην πλάτη του καθίσματος, σπρώχνεις προς τα πάνω και μπροστά.' },
  { id: 'low-cable-fly', group: 'Στήθος', name: 'Τροχαλίες από κάτω προς τα πάνω', kind: 'weight', sets: 3, reps: 12, tip: 'Λαβές χαμηλά, φέρνεις τα χέρια μπροστά στο ύψος του στήθους. Δουλεύει το πάνω στήθος.' },
  { id: 'incline-pushup', group: 'Στήθος', name: 'Κάμψεις σε πάγκο (incline push-ups)', kind: 'reps', sets: 3, reps: 12, tip: 'Χέρια σε πάγκο ή μπάρα. Όσο πιο ψηλά τα χέρια, τόσο πιο εύκολο. Ιδανικό για αρχή.' },
  // Πλάτη
  { id: 'pulldown', group: 'Πλάτη', name: 'Έλξεις τροχαλίας (lat pulldown)', kind: 'weight', sets: 3, reps: 10, tip: 'Μπάρα λίγο πιο ανοιχτά από τους ώμους. Τραβάς μέχρι το πάνω στήθος, αγκώνες προς τα πλευρά. Όχι πίσω από το κεφάλι.' },
  { id: 'row', group: 'Πλάτη', name: 'Κωπηλατική (seated row)', kind: 'weight', sets: 3, reps: 10, tip: 'Πλάτη ίσια, τραβάς τη λαβή στην κοιλιά και σφίγγεις τις ωμοπλάτες. Χωρίς να κουνάς τον κορμό.' },
  { id: 'pullup', group: 'Πλάτη', name: 'Έλξεις μονόζυγου (pull-ups)', kind: 'reps', sets: 3, reps: 6, tip: 'Αν δεν βγαίνουν ακόμα, ξεκίνα με το μηχάνημα υποβοήθησης ή με λάστιχο.' },
  { id: 'db-row', group: 'Πλάτη', name: 'Κωπηλατική με αλτήρα (ένα χέρι)', kind: 'weight', sets: 3, reps: 10, tip: 'Γόνατο και χέρι στον πάγκο, πλάτη παράλληλη. Τραβάς τον αλτήρα προς τον γοφό.' },
  { id: 'bb-row', group: 'Πλάτη', name: 'Κωπηλατική με μπάρα', kind: 'weight', sets: 3, reps: 8, tip: 'Σκύβεις με ίσια πλάτη και λυγισμένα γόνατα, τραβάς τη μπάρα στην κοιλιά.' },
  { id: 'straight-pull', group: 'Πλάτη', name: 'Pullover στην τροχαλία (τεντωμένα χέρια)', kind: 'weight', sets: 3, reps: 12, tip: 'Χέρια σχεδόν τεντωμένα, κατεβάζεις τη μπάρα μέχρι τους μηρούς νιώθοντας την πλάτη.' },
  { id: 'deadlift', group: 'Πλάτη', name: 'Άρση θανάτου (deadlift)', kind: 'weight', sets: 3, reps: 5, tip: 'Η μπάρα κολλητά στα πόδια, πλάτη πάντα ίσια, σπρώχνεις το πάτωμα με τα πόδια. Ξεκίνα ελαφριά και ζήτα να σου τη δείξουν.' },
  { id: 'backext', group: 'Πλάτη', name: 'Εκτάσεις πλάτης (back extension)', kind: 'reps', sets: 3, reps: 12, tip: 'Ανεβαίνεις μέχρι το σώμα να γίνει ευθεία, όχι παραπάνω. Σφίγγεις γλουτούς.' },
  { id: 'chinup', group: 'Πλάτη', name: 'Έλξεις με ανάποδη λαβή (chin-ups)', kind: 'reps', sets: 3, reps: 6, tip: 'Παλάμες προς εσένα, στο άνοιγμα των ώμων. Δουλεύει πλάτη και δικέφαλα. Υπάρχει και με υποβοήθηση.' },
  { id: 'close-pulldown', group: 'Πλάτη', name: 'Έλξεις τροχαλίας με κλειστή λαβή', kind: 'weight', sets: 3, reps: 10, tip: 'Λαβή V ή στενή. Τραβάς προς το στήθος με τους αγκώνες κοντά στο σώμα.' },
  { id: 'tbar-row', group: 'Πλάτη', name: 'Κωπηλατική T-bar', kind: 'weight', sets: 3, reps: 10, tip: 'Στήθος στο στήριγμα αν υπάρχει. Τραβάς προς την κοιλιά και σφίγγεις τις ωμοπλάτες.' },
  { id: 'machine-row', group: 'Πλάτη', name: 'Κωπηλατική σε μηχάνημα (με στήριγμα στήθους)', kind: 'weight', sets: 3, reps: 10, tip: 'Το στήθος ακουμπάει στο μαξιλάρι, άρα η μέση ξεκουράζεται. Τραβάς με τους αγκώνες πίσω.' },
  { id: 'inverted-row', group: 'Πλάτη', name: 'Ανάποδη κωπηλατική (inverted row)', kind: 'reps', sets: 3, reps: 10, tip: 'Κρεμασμένος κάτω από μπάρα σε χαμηλό ύψος, σώμα ευθεία. Τραβάς το στήθος στη μπάρα.' },
  { id: 'single-pulldown', group: 'Πλάτη', name: 'Έλξη τροχαλίας με ένα χέρι', kind: 'weight', sets: 3, reps: 10, tip: 'Καθιστός ή γονατιστός, τραβάς τη λαβή προς το πλευρό. Επαναλήψεις για κάθε χέρι.' },
  { id: 'good-morning', group: 'Πλάτη', name: 'Good morning (με μπάρα)', kind: 'weight', sets: 3, reps: 10, tip: 'Μπάρα στους ώμους, γόνατα λίγο λυγισμένα. Σκύβεις από τους γοφούς με ίσια πλάτη. Ξεκίνα πολύ ελαφριά.' },
  // Ώμοι
  { id: 'shoulder', group: 'Ώμοι', name: 'Πιέσεις ώμων (shoulder press)', kind: 'weight', sets: 3, reps: 10, tip: 'Αλτήρες ή μηχάνημα. Σπρώχνεις πάνω από το κεφάλι χωρίς να καμπουριάζεις τη μέση.' },
  { id: 'ohp', group: 'Ώμοι', name: 'Πιέσεις ώμων με μπάρα (military press)', kind: 'weight', sets: 3, reps: 8, tip: 'Όρθιος, κοιλιά και γλουτοί σφιχτοί, η μπάρα ανεβαίνει σε ευθεία γραμμή.' },
  { id: 'lateral', group: 'Ώμοι', name: 'Πλάγιες εκτάσεις (lateral raises)', kind: 'weight', sets: 3, reps: 12, tip: 'Ελαφριοί αλτήρες. Σηκώνεις στο πλάι μέχρι το ύψος των ώμων, αγκώνες ελαφρώς λυγισμένοι.' },
  { id: 'reardelt', group: 'Ώμοι', name: 'Οπίσθιοι ώμοι (reverse fly)', kind: 'weight', sets: 3, reps: 12, tip: 'Στο pec deck ανάποδα ή σκυμμένος με αλτήρες. Ανοίγεις τα χέρια στο πλάι.' },
  { id: 'facepull', group: 'Ώμοι', name: 'Face pull (τροχαλία με σχοινί)', kind: 'weight', sets: 3, reps: 12, tip: 'Τραβάς το σχοινί προς το πρόσωπο, ανοίγοντας τα χέρια. Καλό για ώμους και στάση σώματος.' },
  { id: 'shrug', group: 'Ώμοι', name: 'Τραπέζιοι (shrugs)', kind: 'weight', sets: 3, reps: 12, tip: 'Σηκώνεις τους ώμους ίσια προς τα αυτιά, κρατάς ένα δευτερόλεπτο, κατεβάζεις αργά.' },
  { id: 'arnold', group: 'Ώμοι', name: 'Arnold press', kind: 'weight', sets: 3, reps: 10, tip: 'Ξεκινάς με τις παλάμες προς εσένα και, καθώς σπρώχνεις πάνω, τις γυρνάς μπροστά.' },
  { id: 'front-raise', group: 'Ώμοι', name: 'Μπροστινές εκτάσεις (front raises)', kind: 'weight', sets: 3, reps: 12, tip: 'Ελαφριοί αλτήρες. Σηκώνεις μπροστά ως το ύψος των ώμων, χωρίς να κουνάς τον κορμό.' },
  { id: 'cable-lateral', group: 'Ώμοι', name: 'Πλάγιες εκτάσεις στην τροχαλία', kind: 'weight', sets: 3, reps: 12, tip: 'Ένα χέρι κάθε φορά, η τροχαλία χαμηλά από την άλλη πλευρά. Σταθερή ένταση σε όλη την κίνηση.' },
  { id: 'machine-lateral', group: 'Ώμοι', name: 'Πλάγιες εκτάσεις σε μηχάνημα', kind: 'weight', sets: 3, reps: 12, tip: 'Οι αγκώνες σπρώχνουν τα μαξιλάρια προς τα πάνω ως το ύψος των ώμων. Κατεβάζεις αργά.' },
  { id: 'upright-row', group: 'Ώμοι', name: 'Όρθια κωπηλατική (upright row)', kind: 'weight', sets: 3, reps: 12, tip: 'Λαβή λίγο πιο ανοιχτή από τους ώμους. Οι αγκώνες ανεβαίνουν ως το ύψος των ώμων, όχι ψηλότερα.' },
  { id: 'machine-shoulder', group: 'Ώμοι', name: 'Πιέσεις ώμων σε μηχάνημα', kind: 'weight', sets: 3, reps: 10, tip: 'Πλάτη κολλητά στο κάθισμα, λαβές στο ύψος των ώμων. Σπρώχνεις χωρίς να κλειδώνεις τους αγκώνες.' },
  // Πόδια
  { id: 'squat', group: 'Πόδια', name: 'Καθίσματα (squat)', kind: 'weight', sets: 3, reps: 10, tip: 'Πόδια στο άνοιγμα των ώμων, πλάτη ίσια, κατεβαίνεις σαν να κάθεσαι σε καρέκλα. Τα γόνατα ακολουθούν τις μύτες.' },
  { id: 'legpress', group: 'Πόδια', name: 'Πρέσα ποδιών (leg press)', kind: 'weight', sets: 3, reps: 10, tip: 'Πόδια στη μέση της πλατφόρμας. Μην κλειδώνεις τα γόνατα πάνω και μη σηκώνεται η μέση κάτω.' },
  { id: 'goblet', group: 'Πόδια', name: 'Καθίσματα με αλτήρα (goblet squat)', kind: 'weight', sets: 3, reps: 10, tip: 'Κρατάς έναν αλτήρα στο στήθος. Ιδανικό για να μάθεις σωστό κάθισμα.' },
  { id: 'lunge', group: 'Πόδια', name: 'Προβολές (lunges)', kind: 'weight', sets: 3, reps: 10, tip: 'Μεγάλο βήμα μπροστά, το πίσω γόνατο κατεβαίνει κοντά στο πάτωμα. Επαναλήψεις για κάθε πόδι.' },
  { id: 'bulgarian', group: 'Πόδια', name: 'Βουλγάρικα καθίσματα (split squat)', kind: 'weight', sets: 3, reps: 8, tip: 'Το πίσω πόδι πάνω σε πάγκο. Κατεβαίνεις κάθετα. Επαναλήψεις για κάθε πόδι.' },
  { id: 'rdl', group: 'Πόδια', name: 'Ρουμάνικη άρση (RDL)', kind: 'weight', sets: 3, reps: 10, tip: 'Γόνατα ελαφρώς λυγισμένα, σπρώχνεις τους γοφούς πίσω με ίσια πλάτη μέχρι να τεντώσουν οι οπίσθιοι μηροί.' },
  { id: 'legext', group: 'Πόδια', name: 'Εκτάσεις ποδιών (leg extension)', kind: 'weight', sets: 3, reps: 12, tip: 'Τεντώνεις τα πόδια ελεγχόμενα και σφίγγεις πάνω. Δουλεύει τους μπροστινούς μηρούς.' },
  { id: 'legcurl', group: 'Πόδια', name: 'Κάμψεις ποδιών (leg curl)', kind: 'weight', sets: 3, reps: 12, tip: 'Λυγίζεις τα γόνατα φέρνοντας τις φτέρνες προς τους γλουτούς. Δουλεύει τους οπίσθιους μηρούς.' },
  { id: 'hipthrust', group: 'Πόδια', name: 'Hip thrust (γλουτοί)', kind: 'weight', sets: 3, reps: 10, tip: 'Πλάτη σε πάγκο, μπάρα ή αλτήρας στους γοφούς. Σηκώνεις τη λεκάνη και σφίγγεις τους γλουτούς πάνω.' },
  { id: 'calf', group: 'Πόδια', name: 'Γάμπες (calf raises)', kind: 'weight', sets: 3, reps: 15, tip: 'Ανεβαίνεις στις μύτες όσο πιο ψηλά γίνεται, κρατάς, κατεβαίνεις αργά.' },
  { id: 'hack-squat', group: 'Πόδια', name: 'Hack squat (μηχάνημα)', kind: 'weight', sets: 3, reps: 10, tip: 'Πλάτη κολλητά στο στήριγμα, πόδια στη μέση της πλατφόρμας. Κατεβαίνεις ελεγχόμενα.' },
  { id: 'smith-squat', group: 'Πόδια', name: 'Καθίσματα στο Smith', kind: 'weight', sets: 3, reps: 10, tip: 'Τα πόδια λίγο μπροστά από τη μπάρα. Πιο ασφαλές χωρίς βοηθό.' },
  { id: 'front-squat', group: 'Πόδια', name: 'Μπροστινά καθίσματα (front squat)', kind: 'weight', sets: 3, reps: 8, tip: 'Η μπάρα στους μπροστινούς ώμους, αγκώνες ψηλά. Κορμός πιο όρθιος, δουλεύει πολύ τους μπροστινούς μηρούς.' },
  { id: 'walking-lunge', group: 'Πόδια', name: 'Προβολές με βάδισμα (walking lunges)', kind: 'weight', sets: 3, reps: 10, tip: 'Προβολές τη μία μετά την άλλη, προχωρώντας. Επαναλήψεις για κάθε πόδι.' },
  { id: 'stepup', group: 'Πόδια', name: 'Ανεβάσματα σε πάγκο (step-ups)', kind: 'weight', sets: 3, reps: 10, tip: 'Ανεβαίνεις σπρώχνοντας με το πόδι που είναι πάνω, όχι με το πίσω. Επαναλήψεις για κάθε πόδι.' },
  { id: 'seated-curl', group: 'Πόδια', name: 'Κάμψεις ποδιών καθιστός', kind: 'weight', sets: 3, reps: 12, tip: 'Το μαξιλάρι πάνω από τους αστραγάλους. Λυγίζεις τα γόνατα και σφίγγεις τους οπίσθιους μηρούς.' },
  { id: 'adductor', group: 'Πόδια', name: 'Προσαγωγοί (μηχάνημα, κλείσιμο)', kind: 'weight', sets: 3, reps: 15, tip: 'Κλείνεις τα πόδια ελεγχόμενα και ανοίγεις αργά. Δουλεύει το μέσα μέρος των μηρών.' },
  { id: 'abductor', group: 'Πόδια', name: 'Απαγωγοί (μηχάνημα, άνοιγμα)', kind: 'weight', sets: 3, reps: 15, tip: 'Ανοίγεις τα πόδια σπρώχνοντας προς τα έξω. Δουλεύει τους πλαϊνούς γλουτούς.' },
  { id: 'seated-calf', group: 'Πόδια', name: 'Γάμπες καθιστός', kind: 'weight', sets: 3, reps: 15, tip: 'Το μαξιλάρι πάνω στα γόνατα. Ανεβαίνεις στις μύτες, κρατάς ένα δευτερόλεπτο, κατεβαίνεις αργά.' },
  // Χέρια
  { id: 'curl-db', group: 'Χέρια', name: 'Δικέφαλα με αλτήρες', kind: 'weight', sets: 3, reps: 10, tip: 'Αγκώνες κολλητά στα πλευρά, χωρίς να κουνάς το σώμα. Κατεβάζεις αργά.' },
  { id: 'curl-bb', group: 'Χέρια', name: 'Δικέφαλα με μπάρα', kind: 'weight', sets: 3, reps: 10, tip: 'Όρθιος, αγκώνες σταθεροί. Αν πονάνε οι καρποί, προτίμησε τη μπάρα «ζιγκ-ζαγκ».' },
  { id: 'hammer', group: 'Χέρια', name: 'Σφυριά (hammer curls)', kind: 'weight', sets: 3, reps: 10, tip: 'Αλτήρες με τις παλάμες να κοιτάνε η μία την άλλη. Δουλεύει δικέφαλα και πήχεις.' },
  { id: 'curl-cable', group: 'Χέρια', name: 'Δικέφαλα στην τροχαλία', kind: 'weight', sets: 3, reps: 12, tip: 'Σταθερή ένταση σε όλη την κίνηση. Αγκώνες ακίνητοι.' },
  { id: 'pushdown', group: 'Χέρια', name: 'Τρικέφαλα στην τροχαλία (pushdown)', kind: 'weight', sets: 3, reps: 12, tip: 'Αγκώνες κολλητά στα πλευρά, σπρώχνεις κάτω μέχρι να τεντώσουν τα χέρια.' },
  { id: 'overhead-tri', group: 'Χέρια', name: 'Τρικέφαλα πάνω από το κεφάλι', kind: 'weight', sets: 3, reps: 12, tip: 'Με αλτήρα ή σχοινί. Οι αγκώνες μένουν δίπλα στο κεφάλι και κοιτάνε μπροστά.' },
  { id: 'skull', group: 'Χέρια', name: 'Skull crushers (τρικέφαλα ξαπλωτός)', kind: 'weight', sets: 3, reps: 10, tip: 'Ξαπλωτός, κατεβάζεις τη μπάρα προς το μέτωπο λυγίζοντας μόνο τους αγκώνες.' },
  { id: 'preacher', group: 'Χέρια', name: 'Δικέφαλα στον πάγκο Scott (preacher curl)', kind: 'weight', sets: 3, reps: 10, tip: 'Το πίσω μέρος του μπράτσου ακουμπάει στο μαξιλάρι. Κατεβάζεις αργά χωρίς να κλειδώνεις τελείως.' },
  { id: 'incline-curl', group: 'Χέρια', name: 'Δικέφαλα σε κεκλιμένο πάγκο', kind: 'weight', sets: 3, reps: 10, tip: 'Πάγκος στις 45°, τα χέρια κρέμονται πίσω από το σώμα. Τεντώνει πολύ τους δικέφαλους.' },
  { id: 'concentration', group: 'Χέρια', name: 'Δικέφαλα συγκέντρωσης (concentration curl)', kind: 'weight', sets: 3, reps: 10, tip: 'Καθιστός, ο αγκώνας ακουμπάει στο εσωτερικό του μηρού. Ένα χέρι κάθε φορά.' },
  { id: 'rope-pushdown', group: 'Χέρια', name: 'Τρικέφαλα στην τροχαλία με σχοινί', kind: 'weight', sets: 3, reps: 12, tip: 'Στο τέλος της κίνησης ανοίγεις το σχοινί προς τα έξω. Αγκώνες κολλητά στα πλευρά.' },
  { id: 'kickback', group: 'Χέρια', name: 'Τρικέφαλα σκυφτός (kickbacks)', kind: 'weight', sets: 3, reps: 12, tip: 'Σκυμμένος, το μπράτσο παράλληλο με το πάτωμα. Τεντώνεις τον αγκώνα πίσω και σφίγγεις.' },
  { id: 'close-bench', group: 'Χέρια', name: 'Πάγκος με κλειστή λαβή', kind: 'weight', sets: 3, reps: 8, tip: 'Λαβή στο άνοιγμα των ώμων, αγκώνες κοντά στο σώμα. Δουλεύει τρικέφαλα και στήθος.' },
  { id: 'wrist-curl', group: 'Χέρια', name: 'Πήχεις (wrist curls)', kind: 'weight', sets: 3, reps: 15, tip: 'Οι πήχεις ακουμπάνε στον πάγκο, κινούνται μόνο οι καρποί. Ελαφρύ βάρος.' },
  // Κοιλιακοί
  { id: 'plank', group: 'Κοιλιακοί', name: 'Σανίδα (plank)', kind: 'time', sets: 3, reps: 30, tip: 'Πήχεις στο πάτωμα, σώμα ευθεία γραμμή από το κεφάλι ως τις φτέρνες. Σφίγγεις κοιλιά και γλουτούς.' },
  { id: 'sideplank', group: 'Κοιλιακοί', name: 'Πλάγια σανίδα', kind: 'time', sets: 2, reps: 25, tip: 'Στηρίζεσαι σε έναν πήχη, γοφοί ψηλά. Χρόνος για κάθε πλευρά.' },
  { id: 'crunch', group: 'Κοιλιακοί', name: 'Κοιλιακοί (crunches)', kind: 'reps', sets: 3, reps: 15, tip: 'Σηκώνεις μόνο τους ώμους από το πάτωμα, χωρίς να τραβάς τον λαιμό.' },
  { id: 'legraise', group: 'Κοιλιακοί', name: 'Ανυψώσεις ποδιών (leg raises)', kind: 'reps', sets: 3, reps: 12, tip: 'Ξαπλωτός ή κρεμασμένος. Σηκώνεις τα πόδια χωρίς να καμπουριάζει η μέση.' },
  { id: 'cablecrunch', group: 'Κοιλιακοί', name: 'Κοιλιακοί στην τροχαλία', kind: 'weight', sets: 3, reps: 12, tip: 'Γονατιστός, σχοινί δίπλα στο κεφάλι. Κυρτώνεις τον κορμό προς τα κάτω σφίγγοντας την κοιλιά.' },
  { id: 'russian', group: 'Κοιλιακοί', name: 'Ρώσικες στροφές (russian twists)', kind: 'reps', sets: 3, reps: 20, tip: 'Καθιστός με γερμένο κορμό, στρίβεις δεξιά-αριστερά. Με ή χωρίς βάρος.' },
  { id: 'hanging-knee', group: 'Κοιλιακοί', name: 'Ανυψώσεις γονάτων κρεμαστός', kind: 'reps', sets: 3, reps: 10, tip: 'Κρεμασμένος από μονόζυγο ή σε στήριγμα αγκώνων. Φέρνεις τα γόνατα στο στήθος χωρίς να κουνιέσαι.' },
  { id: 'bicycle', group: 'Κοιλιακοί', name: 'Ποδηλατάκι (bicycle crunch)', kind: 'reps', sets: 3, reps: 20, tip: 'Αγκώνας προς το αντίθετο γόνατο, εναλλάξ. Αργά, χωρίς να τραβάς τον λαιμό.' },
  { id: 'dead-bug', group: 'Κοιλιακοί', name: 'Dead bug', kind: 'reps', sets: 3, reps: 10, tip: 'Ανάσκελα, χέρια και γόνατα ψηλά. Τεντώνεις αντίθετο χέρι και πόδι με τη μέση κολλημένη στο πάτωμα.' },
  { id: 'ab-wheel', group: 'Κοιλιακοί', name: 'Ροδέλα κοιλιακών (ab wheel)', kind: 'reps', sets: 3, reps: 8, tip: 'Από τα γόνατα, κυλάς μπροστά όσο κρατάς τη μέση ίσια, και γυρνάς πίσω σφίγγοντας την κοιλιά.' },
  { id: 'mountain', group: 'Κοιλιακοί', name: 'Ορειβάτες (mountain climbers)', kind: 'time', sets: 3, reps: 30, tip: 'Θέση κάμψης, φέρνεις τα γόνατα εναλλάξ στο στήθος γρήγορα, με τους γοφούς χαμηλά.' },
  { id: 'woodchop', group: 'Κοιλιακοί', name: 'Woodchop στην τροχαλία', kind: 'weight', sets: 3, reps: 12, tip: 'Στρίβεις τον κορμό τραβώντας τη λαβή διαγώνια, με τα χέρια σχεδόν τεντωμένα. Για κάθε πλευρά.' },
  // Άλλο (όλο το σώμα / λειτουργικές)
  { id: 'kb-swing', group: 'Άλλο', name: 'Αιωρήσεις με kettlebell (KB swing)', kind: 'weight', sets: 3, reps: 15, tip: 'Η κίνηση βγαίνει από τους γοφούς, όχι από τα χέρια. Σπρώχνεις τους γοφούς μπροστά και σφίγγεις γλουτούς.' },
  { id: 'farmer', group: 'Άλλο', name: 'Περπάτημα αγρότη (farmer\'s walk)', kind: 'time', sets: 3, reps: 40, tip: 'Βαριοί αλτήρες στα χέρια, όρθιος με σφιχτή κοιλιά. Περπατάς σταθερά για όσο χρόνο έχεις βάλει.' },
  { id: 'burpee', group: 'Άλλο', name: 'Burpees', kind: 'reps', sets: 3, reps: 10, tip: 'Κάθισμα, χέρια κάτω, πόδια πίσω, κάμψη (προαιρετικά), πίσω πάλι και άλμα. Ρυθμός που αντέχεις.' },
  { id: 'battle-rope', group: 'Άλλο', name: 'Σχοινιά (battle ropes)', kind: 'time', sets: 3, reps: 30, tip: 'Γόνατα λυγισμένα, κοιλιά σφιχτή. Κυματισμοί με τα χέρια, εναλλάξ ή μαζί.' }
];

// Έτοιμα πρότυπα για νέα προπόνηση
const TEMPLATES = [
  { id: 'full', name: 'Όλο το σώμα', hint: 'Full body, 2–3 φορές την εβδομάδα', items: ['warmup', 'squat', 'chest', 'row', 'shoulder', 'pulldown', 'plank'] },
  { id: 'upper', name: 'Πάνω μέρος', hint: 'Upper: στήθος, πλάτη, ώμοι, χέρια', items: ['warmup', 'chest', 'pulldown', 'row', 'shoulder', 'lateral', 'curl-db', 'pushdown'] },
  { id: 'lower', name: 'Κάτω μέρος', hint: 'Lower: πόδια, γλουτοί, κοιλιακοί', items: ['warmup', 'legpress', 'rdl', 'lunge', 'legext', 'legcurl', 'calf', 'plank'] },
  { id: 'push', name: 'Push (σπρώξιμο)', hint: 'Στήθος, ώμοι, τρικέφαλα', items: ['warmup', 'bench', 'incline-db', 'shoulder', 'lateral', 'pushdown', 'overhead-tri'] },
  { id: 'pull', name: 'Pull (τράβηγμα)', hint: 'Πλάτη, οπίσθιοι ώμοι, δικέφαλα', items: ['warmup', 'pulldown', 'row', 'db-row', 'facepull', 'curl-db', 'hammer'] },
  { id: 'legs', name: 'Legs (πόδια)', hint: 'Πόδια και κοιλιακοί', items: ['warmup', 'squat', 'rdl', 'legpress', 'legcurl', 'calf', 'crunch'] }
];

// Τρόφιμα με θερμίδες (kcal) και πρωτεΐνη (g) ανά μερίδα.
// src: 'usda' = ελεγμένο με την επίσημη βάση USDA FoodData Central (23/12/2026), για τη μερίδα που γράφει.
// Χωρίς src = εκτίμηση (φαγητά με πολλά υλικά, μαγαζιά, συσσίτιο): άθροισμα των υλικών τους, αλλάζει από μαγαζί σε μαγαζί.
const DEFAULT_FOODS = [
  // Σπίτι
  { id: 'f-yog', cat: 'home', name: 'Στραγγιστό γιαούρτι 2%', portion: '200 g', kcal: 145, p: 20, src: 'usda' },
  { id: 'f-oat', cat: 'home', name: 'Βρόμη', portion: '40 g', kcal: 150, p: 5, src: 'usda' },
  { id: 'f-egg', cat: 'home', name: 'Αυγό βραστό', portion: '1 μεγάλο (50 g)', kcal: 78, p: 6, src: 'usda' },
  { id: 'f-omel', cat: 'home', name: 'Ομελέτα 3 αυγά με τυρί', portion: '1 μερίδα', kcal: 365, p: 26 },
  { id: 'f-chick', cat: 'home', name: 'Κοτόπουλο ψητό (στήθος)', portion: '150 g', kcal: 250, p: 46, src: 'usda' },
  { id: 'f-thigh', cat: 'home', name: 'Κοτόπουλο ψητό (μπούτι χωρίς πέτσα)', portion: '150 g', kcal: 315, p: 39, src: 'usda' },
  { id: 'f-rice', cat: 'home', name: 'Ρύζι μαγειρεμένο', portion: '150 g', kcal: 195, p: 4, src: 'usda' },
  { id: 'f-pot', cat: 'home', name: 'Πατάτες φούρνου (με λίγο λάδι)', portion: '200 g', kcal: 230, p: 5 },
  { id: 'f-tuna', cat: 'home', name: 'Τόνος σε νερό (κονσέρβα)', portion: '1 κονσέρβα (στραγγισμένος ~110 g)', kcal: 130, p: 28, src: 'usda' },
  { id: 'f-bread', cat: 'home', name: 'Ψωμί ολικής', portion: '1 φέτα', kcal: 70, p: 3, src: 'usda' },
  { id: 'f-turkey', cat: 'home', name: 'Γαλοπούλα', portion: '4 φέτες', kcal: 60, p: 11 },
  { id: 'f-toast', cat: 'home', name: 'Τοστ γαλοπούλα-τυρί', portion: '1 τμχ', kcal: 270, p: 14 },
  { id: 'f-salad', cat: 'home', name: 'Σαλάτα (σακουλάκι) με 1 κ.σ. λάδι', portion: '1 μπολ', kcal: 140, p: 2 },
  { id: 'f-cheese', cat: 'home', name: 'Τυρί κίτρινο (γκούντα, ένταμ)', portion: '30 g', kcal: 105, p: 7, src: 'usda' },
  { id: 'f-feta', cat: 'home', name: 'Φέτα', portion: '30 g', kcal: 80, p: 4, src: 'usda' },
  { id: 'f-mess', cat: 'home', name: 'Συσσίτιο μονάδας (μέση μερίδα)', portion: '1 μερίδα', kcal: 700, p: 30 },
  { id: 'f-milk15', cat: 'home', name: 'Γάλα 1,5%', portion: '250 ml', kcal: 115, p: 8, src: 'usda' },
  { id: 'f-milkf', cat: 'home', name: 'Γάλα πλήρες 3,5%', portion: '250 ml', kcal: 150, p: 8, src: 'usda' },
  { id: 'f-cottage', cat: 'home', name: 'Τυρί cottage', portion: '200 g', kcal: 165, p: 22, src: 'usda' },
  { id: 'f-whites', cat: 'home', name: 'Ασπράδια αυγού', portion: '3 τμχ', kcal: 50, p: 11, src: 'usda' },
  { id: 'f-yogfull', cat: 'home', name: 'Στραγγιστό γιαούρτι 10%', portion: '200 g', kcal: 260, p: 16 },
  { id: 'f-mince', cat: 'home', name: 'Μοσχαρίσιος κιμάς άπαχος (μαγειρεμένος)', portion: '150 g', kcal: 325, p: 39, src: 'usda' },
  { id: 'f-steak', cat: 'home', name: 'Μοσχαρίσια μπριζόλα ψητή', portion: '200 g', kcal: 400, p: 58, src: 'usda' },
  { id: 'f-pork', cat: 'home', name: 'Χοιρινή μπριζόλα ψητή (χωρίς κόκαλο)', portion: '200 g', kcal: 390, p: 54, src: 'usda' },
  { id: 'f-chickbig', cat: 'home', name: 'Κοτόπουλο φιλέτο σχάρας', portion: '200 g', kcal: 330, p: 62, src: 'usda' },
  { id: 'f-salmon', cat: 'home', name: 'Σολομός ψητός', portion: '150 g', kcal: 310, p: 33, src: 'usda' },
  { id: 'f-bass', cat: 'home', name: 'Τσιπούρα ή λαβράκι ψητό', portion: '200 g', kcal: 250, p: 47, src: 'usda' },
  { id: 'f-shrimp', cat: 'home', name: 'Γαρίδες βραστές', portion: '150 g', kcal: 150, p: 36, src: 'usda' },
  { id: 'f-pasta', cat: 'home', name: 'Μακαρόνια μαγειρεμένα', portion: '200 g', kcal: 315, p: 12, src: 'usda' },
  { id: 'f-bolo', cat: 'home', name: 'Μακαρόνια με κιμά', portion: '1 πιάτο', kcal: 650, p: 30 },
  { id: 'f-brown', cat: 'home', name: 'Καστανό ρύζι μαγειρεμένο', portion: '150 g', kcal: 185, p: 4, src: 'usda' },
  { id: 'f-quinoa', cat: 'home', name: 'Κινόα μαγειρεμένη', portion: '150 g', kcal: 180, p: 7, src: 'usda' },
  { id: 'f-fries', cat: 'home', name: 'Πατάτες τηγανητές', portion: '150 g', kcal: 470, p: 5, src: 'usda' },
  { id: 'f-sweetpot', cat: 'home', name: 'Γλυκοπατάτα ψητή', portion: '200 g', kcal: 180, p: 4, src: 'usda' },
  { id: 'f-lentils', cat: 'home', name: 'Φακές (σούπα)', portion: '1 πιάτο', kcal: 400, p: 20 },
  { id: 'f-beans', cat: 'home', name: 'Φασολάδα', portion: '1 πιάτο', kcal: 450, p: 18 },
  { id: 'f-chickpea', cat: 'home', name: 'Ρεβίθια (σούπα)', portion: '1 πιάτο', kcal: 420, p: 18 },
  { id: 'f-gemista', cat: 'home', name: 'Γεμιστά', portion: '2 τμχ', kcal: 450, p: 8 },
  { id: 'f-mousaka', cat: 'home', name: 'Μουσακάς', portion: '1 μερίδα', kcal: 600, p: 22 },
  { id: 'f-pastitsio', cat: 'home', name: 'Παστίτσιο', portion: '1 μερίδα', kcal: 650, p: 28 },
  { id: 'f-spanak', cat: 'home', name: 'Σπανακόπιτα', portion: '1 κομμάτι', kcal: 350, p: 9 },
  { id: 'f-tyrop', cat: 'home', name: 'Τυρόπιτα', portion: '1 τμχ', kcal: 400, p: 12 },
  { id: 'f-horiatiki', cat: 'home', name: 'Χωριάτικη σαλάτα (με φέτα και λάδι)', portion: '1 μπολ', kcal: 350, p: 9 },
  { id: 'f-broccoli', cat: 'home', name: 'Μπρόκολο βραστό', portion: '150 g', kcal: 55, p: 4, src: 'usda' },
  { id: 'f-tomato', cat: 'home', name: 'Ντομάτα', portion: '1 μέτρια', kcal: 22, p: 1, src: 'usda' },
  { id: 'f-cucumber', cat: 'home', name: 'Αγγούρι', portion: '1 μεγάλο', kcal: 45, p: 2, src: 'usda' },
  { id: 'f-avocado', cat: 'home', name: 'Αβοκάντο', portion: 'μισό (100 g)', kcal: 160, p: 2, src: 'usda' },
  { id: 'f-whitebread', cat: 'home', name: 'Ψωμί λευκό', portion: '1 φέτα', kcal: 75, p: 3, src: 'usda' },
  { id: 'f-pita', cat: 'home', name: 'Αραβική πίτα ολικής', portion: '1 τμχ', kcal: 170, p: 6, src: 'usda' },
  { id: 'f-tortilla', cat: 'home', name: 'Τορτίγια', portion: '1 τμχ', kcal: 140, p: 4, src: 'usda' },
  { id: 'f-rusk', cat: 'home', name: 'Φρυγανιές ολικής', portion: '2 τμχ', kcal: 80, p: 3 },
  { id: 'f-honey', cat: 'home', name: 'Μέλι', portion: '1 κ.σ.', kcal: 64, p: 0, src: 'usda' },
  { id: 'f-pb', cat: 'home', name: 'Φυστικοβούτυρο', portion: '1 κ.σ. (16 g)', kcal: 95, p: 4, src: 'usda' },
  { id: 'f-oil', cat: 'home', name: 'Ελαιόλαδο', portion: '1 κ.σ.', kcal: 120, p: 0, src: 'usda' },
  { id: 'f-oatmilk', cat: 'home', name: 'Βρόμη με γάλα', portion: '40 g + 200 ml', kcal: 250, p: 12 },
  // Έξω / ντελίβερι
  { id: 'd-kalam', cat: 'out', name: 'Καλαμάκια κοτόπουλο μερίδα (με σαλάτα)', portion: '1 μερίδα', kcal: 650, p: 50, good: true },
  { id: 'd-grill', cat: 'out', name: 'Κοτόπουλο σχάρας με ρύζι', portion: '1 μερίδα', kcal: 650, p: 50, good: true },
  { id: 'd-poke', cat: 'out', name: 'Poke bowl', portion: '1 μπολ', kcal: 650, p: 35, good: true },
  { id: 'd-burrito', cat: 'out', name: 'Burrito bowl κοτόπουλο', portion: '1 μπολ', kcal: 700, p: 45, good: true },
  { id: 'd-burger', cat: 'out', name: 'Μπιφτέκια με σαλάτα', portion: '1 μερίδα', kcal: 600, p: 40, good: true },
  { id: 'd-pita', cat: 'out', name: 'Πίτα γύρο χοιρινό', portion: '1 τμχ', kcal: 600, p: 25 },
  { id: 'd-kalamp', cat: 'out', name: 'Καλαμάκια χοιρινά με πατάτες', portion: '1 μερίδα', kcal: 900, p: 45 },
  { id: 'd-pizza', cat: 'out', name: 'Πίτσα μαργαρίτα', portion: '2 κομμάτια', kcal: 545, p: 25, src: 'usda' },
  { id: 'd-crepe', cat: 'out', name: 'Κρέπα σοκολάτα', portion: '1 τμχ', kcal: 650, p: 10 },
  { id: 'd-souvl', cat: 'out', name: 'Καλαμάκι χοιρινό', portion: '1 τμχ', kcal: 150, p: 15 },
  { id: 'd-pitachick', cat: 'out', name: 'Πίτα καλαμάκι κοτόπουλο', portion: '1 τμχ', kcal: 500, p: 30 },
  { id: 'd-gyrochick', cat: 'out', name: 'Πίτα γύρο κοτόπουλο', portion: '1 τμχ', kcal: 550, p: 30 },
  { id: 'd-kebab', cat: 'out', name: 'Πίτα κεμπάπ', portion: '1 τμχ', kcal: 600, p: 25 },
  { id: 'd-club', cat: 'out', name: 'Club sandwich με πατάτες', portion: '1 μερίδα', kcal: 1000, p: 40 },
  { id: 'd-fastburger', cat: 'out', name: 'Burger με πατάτες (fast food)', portion: '1 μενού χωρίς αναψυκτικό', kcal: 1000, p: 35 },
  { id: 'd-caesar', cat: 'out', name: 'Σαλάτα Caesar με κοτόπουλο', portion: '1 μπολ', kcal: 550, p: 35 },
  { id: 'd-sushi', cat: 'out', name: 'Sushi', portion: '8 κομμάτια', kcal: 400, p: 16 },
  { id: 'd-bougatsa', cat: 'out', name: 'Μπουγάτσα με κρέμα', portion: '1 μερίδα', kcal: 450, p: 10 },
  { id: 'd-loukoum', cat: 'out', name: 'Λουκουμάδες', portion: '1 μερίδα', kcal: 500, p: 6 },
  // Σνακ
  { id: 's-banana', cat: 'snack', name: 'Μπανάνα', portion: '1 μέτρια', kcal: 105, p: 1, src: 'usda' },
  { id: 's-apple', cat: 'snack', name: 'Μήλο', portion: '1 μέτριο (180 g)', kcal: 95, p: 0, src: 'usda' },
  { id: 's-nuts', cat: 'snack', name: 'Ξηροί καρποί', portion: '30 g (χούφτα)', kcal: 180, p: 6, src: 'usda' },
  { id: 's-bar', cat: 'snack', name: 'Μπάρα πρωτεΐνης', portion: '1 τμχ', kcal: 200, p: 20 },
  { id: 's-chips', cat: 'snack', name: 'Πατατάκια', portion: 'σακουλάκι 45 g', kcal: 240, p: 3, src: 'usda' },
  { id: 's-orange', cat: 'snack', name: 'Πορτοκάλι', portion: '1 μέτριο', kcal: 62, p: 1, src: 'usda' },
  { id: 's-pear', cat: 'snack', name: 'Αχλάδι', portion: '1 μέτριο', kcal: 100, p: 1, src: 'usda' },
  { id: 's-grapes', cat: 'snack', name: 'Σταφύλι', portion: '150 g', kcal: 104, p: 1, src: 'usda' },
  { id: 's-straw', cat: 'snack', name: 'Φράουλες', portion: '150 g', kcal: 48, p: 1, src: 'usda' },
  { id: 's-melon', cat: 'snack', name: 'Καρπούζι', portion: '300 g', kcal: 90, p: 2, src: 'usda' },
  { id: 's-dates', cat: 'snack', name: 'Χουρμάδες', portion: '3 τμχ', kcal: 200, p: 1, src: 'usda' },
  { id: 's-almond', cat: 'snack', name: 'Αμύγδαλα', portion: '30 g', kcal: 170, p: 6, src: 'usda' },
  { id: 's-walnut', cat: 'snack', name: 'Καρύδια', portion: '30 g', kcal: 195, p: 5, src: 'usda' },
  { id: 's-milkchoc', cat: 'snack', name: 'Σοκολάτα γάλακτος', portion: '40 g', kcal: 215, p: 3, src: 'usda' },
  { id: 's-darkchoc', cat: 'snack', name: 'Μαύρη σοκολάτα 70%', portion: '30 g', kcal: 170, p: 2, src: 'usda' },
  { id: 's-ricecake', cat: 'snack', name: 'Ρυζογκοφρέτες', portion: '2 τμχ', kcal: 70, p: 1, src: 'usda' },
  { id: 's-popcorn', cat: 'snack', name: 'Ποπ κορν (χωρίς βούτυρο)', portion: '30 g', kcal: 115, p: 4, src: 'usda' },
  { id: 's-whey', cat: 'snack', name: 'Πρωτεΐνη σε σκόνη (whey)', portion: '1 δόση 30 g', kcal: 120, p: 24 },
  { id: 's-croissant', cat: 'snack', name: 'Κρουασάν σοκολάτα', portion: '1 τμχ', kcal: 300, p: 5 },
  { id: 's-koulouri', cat: 'snack', name: 'Κουλούρι Θεσσαλονίκης', portion: '1 τμχ', kcal: 250, p: 8 },
  { id: 's-icecream', cat: 'snack', name: 'Παγωτό', portion: '1 μπάλα', kcal: 140, p: 2 },
  // Ποτά
  { id: 'b-freddo', cat: 'drink', name: 'Freddo espresso σκέτος', portion: '1 ποτήρι', kcal: 5, p: 0 },
  { id: 'b-freddos', cat: 'drink', name: 'Freddo espresso μέτριος', portion: '1 ποτήρι', kcal: 40, p: 0 },
  { id: 'b-cappu', cat: 'drink', name: 'Freddo cappuccino μέτριος', portion: '1 ποτήρι', kcal: 100, p: 4 },
  { id: 'b-cola', cat: 'drink', name: 'Αναψυκτικό', portion: '330 ml', kcal: 140, p: 0, src: 'usda' },
  { id: 'b-beer', cat: 'drink', name: 'Μπύρα', portion: '500 ml', kcal: 215, p: 2, src: 'usda' },
  { id: 'b-oj', cat: 'drink', name: 'Χυμός πορτοκάλι', portion: '250 ml', kcal: 110, p: 2, src: 'usda' },
  { id: 'b-wine', cat: 'drink', name: 'Κρασί', portion: '1 ποτήρι 150 ml', kcal: 125, p: 0, src: 'usda' },
  { id: 'b-shot', cat: 'drink', name: 'Σφηνάκι (βότκα, ουίσκι)', portion: '40 ml', kcal: 95, p: 0, src: 'usda' },
  { id: 'b-mix', cat: 'drink', name: 'Ποτό με αναψυκτικό', portion: '1 ποτήρι', kcal: 200, p: 0 },
  { id: 'b-zero', cat: 'drink', name: 'Αναψυκτικό zero', portion: '330 ml', kcal: 1, p: 0, src: 'usda' },
  { id: 'b-energy', cat: 'drink', name: 'Ενεργειακό ποτό', portion: '250 ml', kcal: 110, p: 0, src: 'usda' },
  { id: 'b-frappe', cat: 'drink', name: 'Φραπέ μέτριος με γάλα', portion: '1 ποτήρι', kcal: 90, p: 2 },
  { id: 'b-greek', cat: 'drink', name: 'Ελληνικός καφές μέτριος', portion: '1 φλιτζάνι', kcal: 25, p: 0 },
  { id: 'b-shake', cat: 'drink', name: 'Πρωτεΐνη με γάλα', portion: '1 δόση + 250 ml', kcal: 235, p: 32 }
];
const FOOD_CATS = { home: 'Σπίτι', out: 'Έξω / ντελίβερι', snack: 'Σνακ', drink: 'Ποτά', mine: 'Δικά μου' };

const MEALS = { breakfast: 'Πρωινό', lunch: 'Μεσημεριανό', dinner: 'Βραδινό', snack: 'Σνακ' };

const DEFAULT_SHOP = [
  ['Αυγά', 'Πρωτεΐνη'], ['Στραγγιστό γιαούρτι', 'Πρωτεΐνη'], ['Τόνος σε νερό', 'Πρωτεΐνη'], ['Γαλοπούλα', 'Πρωτεΐνη'], ['Κοτόπουλο (1 κιλό)', 'Πρωτεΐνη'], ['Τυρί', 'Πρωτεΐνη'],
  ['Βρόμη', 'Υδατάνθρακες'], ['Ψωμί ολικής', 'Υδατάνθρακες'], ['Ρύζι', 'Υδατάνθρακες'], ['Πατάτες', 'Υδατάνθρακες'],
  ['Μπανάνες', 'Φρούτα & λαχανικά'], ['Μήλα', 'Φρούτα & λαχανικά'], ['Έτοιμες σαλάτες', 'Φρούτα & λαχανικά'],
  ['Ξηροί καρποί', 'Σνακ']
];

const ACTIVITY = [
  { v: 1.375, label: 'Λίγη κίνηση', hint: 'γραφείο, γυμναστήριο 1–3 φορές' },
  { v: 1.55, label: 'Μέτρια κίνηση', hint: 'πολύ ποδαρόδρομο ή γυμναστήριο 3–5 φορές' },
  { v: 1.725, label: 'Πολλή κίνηση', hint: 'σωματική δουλειά και γυμναστήριο' }
];
const GOALS = [
  { v: 'cut', label: 'Να χάσω λίπος', delta: -400, hint: 'μικρό έλλειμμα, για να πέφτει η κοιλιά χωρίς να χάνεις δύναμη' },
  { v: 'keep', label: 'Να μείνω ίδιος', delta: 0, hint: 'όσες θερμίδες καις' },
  { v: 'bulk', label: 'Να βάλω μάζα', delta: 250, hint: 'μικρό πλεόνασμα' }
];

const GUIDE = {
  hand: [
    ['Πρωτεΐνη', '1–2 παλάμες', 'κοτόπουλο, αυγά, τόνος, κρέας, γιαούρτι'],
    ['Υδατάνθρακες', '1 χούφτα', 'ρύζι, πατάτες, ψωμί, βρόμη'],
    ['Λαχανικά', '1–2 γροθιές', 'σαλάτα, λαχανικά'],
    ['Λίπος', '1 αντίχειρας', 'λάδι, τυρί, ξηροί καρποί']
  ],
  hidden: [
    'Αναψυκτικά, χυμοί και ζαχαρωμένοι καφέδες. Ο freddo σκέτος ή με λίγη ζάχαρη είναι οκ.',
    'Αλκοόλ: κράτα το για το Σαββατοκύριακο και με μέτρο.',
    'Τσιμπολόγημα το βράδυ. Αν πεινάς, γιαούρτι ή ένα φρούτο.',
    'Ντελίβερι το πολύ 2–3 φορές την εβδομάδα, από τις καλές επιλογές.'
  ],
  prep: [
    'Ψήσε μαζί 1 κιλό κοτόπουλο και ένα ταψί πατάτες ή ρύζι.',
    'Βράσε 8–10 αυγά.',
    'Μοίρασέ τα σε τάπερ στο ψυγείο. Φτάνουν μέχρι Τετάρτη–Πέμπτη.'
  ],
  day: [
    ['Πρωινό', 'Γιαούρτι με βρόμη και μπανάνα, ή τοστ γαλοπούλα με 2 βραστά αυγά'],
    ['Στη μονάδα', 'Ό,τι δίνει το συσσίτιο, και ένα σνακ στην τσέπη (μπανάνα, ξηροί καρποί, μπάρα)'],
    ['Μεσημέρι σπίτι', 'Τάπερ: κοτόπουλο με ρύζι ή πατάτες και μια σαλάτα'],
    ['Βράδυ', 'Τόνος με ψωμί, ομελέτα, ή ένα «έξυπνο» ντελίβερι']
  ]
};
