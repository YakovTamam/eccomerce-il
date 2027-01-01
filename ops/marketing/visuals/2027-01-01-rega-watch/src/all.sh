cd /tmp/claude-0/s/083722314910/scratchpad/rega
CYT=4 ../bv/bin/python parts.py 24 world shadow > look/r0.log 2>&1
printf '%s\n' "case_steel case_gold case_dark strap_cognac strap_coal back_gold bstrap_forest" "bezel_steel bezel_gold bezel_dark strap_forest strap_sand back_steel bstrap_sand" "move bal dial_sea dial_copper dial_night dial_milk back_dark bstrap_cognac bstrap_coal" "marks_steel marks_gold marks_dark glass hand_h_steel hand_h_gold hand_h_dark hand_m_steel hand_m_gold hand_m_dark hand_s_blued hand_s_gold buckle_steel buckle_gold buckle_dark bbuckle_steel bbuckle_gold bbuckle_dark" | xargs -P4 -I{} sh -c 'CYT=1 ../bv/bin/python parts.py 32 {} > look/r_$(echo {} | cut -c1-5).log 2>&1'
touch all.done
